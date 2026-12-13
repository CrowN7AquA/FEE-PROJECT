
import { safeUrl } from './core.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

const endpoints = {
    earthquakes: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson',

    natural: 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=7&limit=20'
};

const point = (lon, lat) =>
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= -180 &&
    lon <= 180 &&
    lat >= -90 &&
    lat <= 90;

export function parseEarthquakes(data) {
    return (Array.isArray(data?.features)
        ? data.features : []).flatMap(f => {

        const [lon, lat] = f.geometry?.coordinates || [];
        const p = f.properties || {};

        if (!point(lon, lat) || !Number.isFinite(p.time)) {
            return [];
        }

        return [{
            id: 'usgs-' + f.id,
            kind: 'Earthquake',
            title: p.title || p.place || 'Earthquake',
            lon,
            lat,
            time: new Date(p.time).toISOString(),
            source: 'USGS',
            url: safeUrl(p.url) ||
                'https://earthquake.usgs.gov/',
            detail: Number.isFinite(p.mag)
                ? 'Magnitude ' + p.mag : ''
        }];
    });
}

export function parseNatural(data) {
    return (Array.isArray(data?.events)
        ? data.events : []).flatMap(e => {

        const g = [...(e.geometry || [])]
            .filter(x =>
                x.type === 'Point' &&
                point(x.coordinates?.[0], x.coordinates?.[1]) &&
                Number.isFinite(Date.parse(x.date))
            )
            .sort((a, b) =>
                Date.parse(b.date) - Date.parse(a.date)
            )[0];

        if (!g) return [];

        const [lon, lat] = g.coordinates;

        return [{
            id: 'nasa-' + e.id,
            kind: e.categories?.[0]?.title || 'Natural event',
            title: e.title || 'Natural event',
            lon,
            lat,
            time: g.date,
            source: 'NASA EONET',
            url: safeUrl(e.sources?.[0]?.url) ||
                'https://eonet.gsfc.nasa.gov/',
            detail: g.magnitudeValue != null
                ? `${g.magnitudeValue} ${g.magnitudeUnit || ''}`
                : ''
        }];
    });
}

async function getJSON(url) {
    const r = await fetch(url, {
        headers: {
            Accept: 'application/json'
        },
        signal: AbortSignal.timeout(18000)
    });

    if (!r.ok) {
        throw Error('HTTP ' + r.status);
    }

    return r.json();
}

export async function fetchNatural(
    fetchJSON = getJSON,
    runCurl = run
) {
    try {
        const data = await fetchJSON(endpoints.natural);

        if (!Array.isArray(data.events)) {
            throw Error('Invalid NASA response');
        }

        return data;

    } catch (error) {

        console.warn(
            'NASA fetch failed; trying curl fallback.'
        );

        const { stdout } = await runCurl(
            process.platform === 'win32'
                ? 'curl.exe' : 'curl',

            [
                '-fsS',
                '--max-time', '60',
                '-H', 'Accept: application/json',
                endpoints.natural
            ],

            {
                timeout: 65000,
                maxBuffer: 8 * 1024 * 1024,
                encoding: 'utf8',
                windowsHide: true
            }
        );

        const data = JSON.parse(stdout);

        if (!Array.isArray(data.events)) {
            throw Error('Invalid NASA response');
        }

        return data;
    }
}

let last = null;
let pending = null;

export async function hazardsFeed() {

    if (last && Date.now() - last.time < 5 * 60000) {
        return last.data;
    }

    if (pending) return pending;

    pending = (async () => {

        const result = await Promise.allSettled([

            (async () => {
                const data = await getJSON(endpoints.earthquakes);

                if (!Array.isArray(data.features)) {
                    throw Error('Invalid USGS response');
                }

                return parseEarthquakes(data);
            })(),

            (async () => {
                const data = await fetchNatural();
                return parseNatural(data);
            })()

        ]);

        const events = result
            .flatMap(r =>
                r.status === 'fulfilled' ? r.value : []
            )
            .sort((a, b) =>
                Date.parse(b.time) - Date.parse(a.time)
            );

        const sources = result.map((r, i) => ({
            name: i === 0 ? 'USGS' : 'NASA EONET',
            ok: r.status === 'fulfilled',
            count: r.status === 'fulfilled'
                ? r.value.length : 0
        }));

        const data = {
            events,
            sources,
            updatedAt: new Date().toISOString()
        };

        if (sources.every(x => x.ok)) {
            last = {
                time: Date.now(),
                data
            };
        }

        return data;

    })().finally(() => pending = null);

    return pending;
}
