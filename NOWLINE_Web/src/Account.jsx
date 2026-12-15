
import { useState } from 'react';

import {
    Routes,
    Route,
    NavLink,
    Navigate,
    Link,
    useSearchParams,
    useNavigate
} from 'react-router-dom';

import { useApp, useRemote } from './hooks';
import { api } from './api';
import { DeleteAccount } from './AuthUI';

import {
    PageHead,
    ArticleGrid,
    ErrorState,
    Loading,
    money,
    date
} from './components';


// ACCOUNT PAGE

export default function Account() {
    const { user } = useApp();

    return <>
        <PageHead
            eyebrow="YOUR ACCOUNT"
            title={'Welcome, ' + user.name.split(' ')[0] + '.'}
            description="Your saved stories, contribution records and coverage activity."
        />

        <section className="wrap section compact">

            <nav className="tabs accounttabs">

                <NavLink to="/account/saved">
                    Saved news
                </NavLink>

                <NavLink to="/account/donations">
                    Donation history
                </NavLink>

                <NavLink to="/account/activity">
                    Coverage activity
                </NavLink>

                <NavLink to="/account/settings">
                    Settings
                </NavLink>

            </nav>

            <Routes>

                <Route
                    index
                    element={
                        <Navigate to="/account/saved" replace/>
                    }
                />

                <Route
                    path="saved"
                    element={<Saved/>}
                />

                <Route
                    path="donations"
                    element={<History/>}
                />

                <Route
                    path="activity"
                    element={<Activity/>}
                />

                <Route
                    path="settings"
                    element={<Settings/>}
                />

                <Route
                    path="*"
                    element={
                        <Navigate to="/account/saved" replace/>
                    }
                />

            </Routes>

        </section>
    </>;
}


// SAVED NEWS

function Saved() {
    const { saved } = useApp();

    const [params, setParams] = useSearchParams();

    const kind = params.get('tab') === 'favorites'
        ? 'favorites'
        : 'bookmarks';

    const setKind = tab => setParams({ tab });

    return <>

        <div className="tabs">

            <button
                className={kind === 'bookmarks' ? 'active' : ''}
                onClick={() => setKind('bookmarks')}
            >
                Bookmarks ({saved.bookmarks.length})
            </button>

            <button
                className={kind === 'favorites' ? 'active' : ''}
                onClick={() => setKind('favorites')}
            >
                Favourites ({saved.favorites.length})
            </button>

        </div>

        <ArticleGrid articles={saved[kind]}/>

    </>;
}


// DONATION HISTORY

function History() {
    const r = useRemote('/donations/history');

    const { notify } = useApp();

    const [checking, setChecking] = useState(null);

    async function check(id) {

        setChecking(id);

        try {

            const d = await api(
                '/donations/' + id + '/check',
                {
                    method: 'POST',
                    body: {}
                }
            );

            notify('Payment status: ' + d.status);

            r.retry();

        } catch (e) {

            notify(e.message);

        } finally {

            setChecking(null);

        }
    }

    if (r.loading) {
        return <Loading text="Loading donation history…"/>;
    }

    if (r.error) {
        return <ErrorState {...r}/>;
    }

    return <>

        <h2>My contributions</h2>

        <div className="tablewrap">

            <table>

                <thead>
                    <tr>
                        {[
                            'ID',
                            'Amount',
                            'Mode',
                            'Method',
                            'Status',
                            'Date',
                            'Action'
                        ].map(h => (
                            <th key={h}>{h}</th>
                        ))}
                    </tr>
                </thead>

                <tbody>

                    {r.data.map(d => (

                        <tr key={d.donation_id}>

                            <td>#{d.donation_id}</td>

                            <td>{money(d.amount_paise)}</td>

                            <td>{d.mode}</td>

                            <td>{d.method}</td>

                            <td>{d.status}</td>

                            <td>{date(d.created_at)}</td>

                            <td>

                                {d.status === 'pending' && (

                                    <button
                                        className="outline small"
                                        disabled={checking !== null}
                                        onClick={() => check(d.donation_id)}
                                    >
                                        {checking === d.donation_id
                                            ? 'Checking…'
                                            : 'Check'}
                                    </button>

                                )}

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

        {!r.data.length && (
            <p>No donations yet.</p>
        )}

        <Link className="btn" to="/donate">
            Donation desk →
        </Link>

    </>;
}


// COVERAGE ACTIVITY

function Activity() {

    const r = useRemote('/coverage/my-activity');

    const { notify } = useApp();

    const [busy, setBusy] = useState(false);

    async function removeActivity(id = null) {

        if (busy) return;

        const confirmed = window.confirm(
            id === null
                ? 'Are you sure you want to clear your entire coverage history? This cannot be undone.'
                : 'Are you sure you want to delete this activity?'
        );

        if (!confirmed) return;

        setBusy(true);

        try {

            const url = '/coverage/my-activity' +
                (id === null ? '' : '/' + id);

            await api(url, {
                method: 'DELETE',
                body: {}
            });

            notify(
                id === null
                    ? 'Coverage history cleared successfully.'
                    : 'Activity deleted successfully.'
            );

            await r.retry();

        } catch (e) {

            notify(e.message);

        } finally {

            setBusy(false);

        }
    }

    if (r.loading) {
        return <Loading text="Loading your activity…"/>;
    }

    if (r.error) {
        return <ErrorState {...r}/>;
    }

    return <>

        <h2>My coverage activity</h2>

        <p>
            Signed-in actions recorded by the live coverage page.
        </p>

        {r.data.length > 0 && (

            <button
                className="btn"
                disabled={busy}
                onClick={() => removeActivity()}
                style={{
                    margin: '15px 0',
                    background: '#e50914',
                    color: '#ffffff'
                }}
            >
                {busy ? 'Processing…' : 'Clear History'}
            </button>

        )}

        <div className="tablewrap">

            <table>

                <thead>

                    <tr>

                        <th>Action</th>

                        <th>Article / option</th>

                        <th>Time</th>

                        <th>Manage</th>

                    </tr>

                </thead>

                <tbody>

                    {r.data.map(a => (

                        <tr key={a.action_id}>

                            <td>{a.action_type}</td>

                            <td>
                                {a.title || a.option_value || '—'}
                            </td>

                            <td>{date(a.created_at)}</td>

                            <td>

                                <button
                                    className="outline small"
                                    disabled={busy}
                                    onClick={() =>
                                        removeActivity(a.action_id)
                                    }
                                    style={{
                                        color: '#ff5555',
                                        borderColor: '#ff5555'
                                    }}
                                >
                                    Delete
                                </button>

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

        {!r.data.length && (

            <p>
                No actions yet.{' '}

                <Link to="/live">
                    Explore coverage
                </Link>.

            </p>

        )}

    </>;
}


// PROFILE AND SETTINGS

function Settings() {

    const {
        user,
        updateProfile,
        logout,
        accountDeleted,
        notify
    } = useApp();

    const nav = useNavigate();

    const [name, setName] = useState(user.name);

    const [busy, setBusy] = useState(false);

    async function save(e) {

        e.preventDefault();

        setBusy(true);

        try {

            await updateProfile(name.trim());

            notify('Profile updated.');

        } catch (e) {

            notify(e.message);

        } finally {

            setBusy(false);

        }
    }

    return (

        <div className="panel form">

            <h2>Profile & settings</h2>

            <form className="form" onSubmit={save}>

                <label>

                    Display name

                    <input
                        value={name}
                        onChange={e => setName(e.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                    />

                </label>

                <div className="nw-locked-email">
                    <span>Email address</span>
                    <div className="nw-locked-email-value"><span>{user.email}</span><span aria-hidden="true">🔒</span></div>
                    <small>Email address cannot be edited.</small>
                </div>

                <button
                    className="btn"
                    disabled={busy}
                >
                    {busy ? 'Saving…' : 'Save profile'}
                </button>

            </form>

            <button
                className="outline"
                onClick={async () => {

                    try {

                        if(await logout()) nav('/');

                    } catch (e) {

                        notify(e.message);

                    }
                }}
            >
                Sign out
            </button>
            {new URLSearchParams(window.location.search).get('authError')&&<p role="alert" className="nw-auth-error">{new URLSearchParams(window.location.search).get('authError')}</p>}
            <DeleteAccount user={user} onDeleted={()=>{accountDeleted();nav('/login?authNotice=deleted',{replace:true});}}/>
        </div>

    );
}
