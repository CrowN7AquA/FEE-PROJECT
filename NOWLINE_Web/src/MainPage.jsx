
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp, useRemote } from './hooks';
import { ArticleGrid, FeedStatus, Loading, ErrorState, money } from './components';
import { SiteHeader, SiteFooter } from './SiteChrome';
import ScrollSnapSection from './ScrollSnapSection';

const DROPDOWN_TOPICS = ["World", "Science", "Economy", "Climate"];

const LETTERS = [
  { char: 'N', rest: 'EWS', desc: 'We connect readers to news, disaster information and a transparent relief contribution desk.' },
  { char: 'O', rest: 'RBIT', desc: 'Global coverage. From wars to climate shifts, we track the crises shaping our world.' },
  { char: 'W', rest: 'ORK', desc: 'Work for nation. We connect readers to relief information and responsible donation options.' },
  { char: 'L', rest: 'IVE', desc: 'Live coverage. Source-linked news and natural event feeds.' },
  { char: 'I', rest: 'NFORM', desc: 'Inform. We deliver published reports and climate intelligence.' },
  { char: 'N', rest: 'ATURE', desc: "Nature's fury. Earthquakes, tsunamis, hurricanes, and the climate anomalies reshaping our planet." },
  { char: 'E', rest: 'ARTH', desc: 'Earth impact. Understanding how natural disasters and human conflicts reshape our world.' }
];

function MainPage({ user }) {
  const { logout, notify, saved } = useApp();
  const feed = useRemote('/news?topic=latest');
  const pay = useRemote('/donations/config');
  const totals = useRemote('/donations/totals');

  const tickerItems = (feed.data?.articles || [])
    .slice(0, 6)
    .map(a => a.source + ' · ' + a.title);

  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const [topicsOpen, setTopicsOpen] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [scrollY, setScrollY] = useState(0);

  const leaveTimer = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 150);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    return () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    };
  }, []);

  useEffect(() => {
    let raf = null;

    const onScroll = () => {
      if (raf) return;

      raf = requestAnimationFrame(() => {
        setScrollY(window.scrollY);
        raf = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    const els = document.querySelectorAll('.mp-reveal');

    els.forEach((el) => observer.observe(el));

    return () => els.forEach((el) => observer.unobserve(el));
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (!event.target.closest('.topics')) {
        setTopicsOpen(false);
      }
    }

    document.addEventListener('click', handleClickOutside);

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  async function handleLogout() {
    try {
      await logout();
      navigate("/");
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  }

  const isLocked = scrollY > 5;
  const isHovering = hoveredIdx !== null && !isLocked;

  const handleLetterEnter = (i) => {
    if (isLocked) return;

    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }

    setHoveredIdx(i);
  };

  const handleTitleLeave = () => {
    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
    }

    leaveTimer.current = setTimeout(() => {
      setHoveredIdx(null);
      leaveTimer.current = null;
    }, 200);
  };

  const getLetterStyle = (i) => {
    if (isHovering) {
      return {
        transform: 'none',
        opacity: 1
      };
    }

    const dx = scrollY * (i - 3) * 0.15;
    const dy = scrollY * (i % 2 === 0 ? 0.15 : -0.15);
    const rot = scrollY * (i - 3) * 0.08;

    return {
      transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`,
      opacity: Math.max(0, 1 - scrollY / 400)
    };
  };

  const blob1X = 25 + Math.sin(scrollY * 0.0012) * 25;
  const blob1Y = 35 + Math.cos(scrollY * 0.0015) * 20;

  const blob2X = 75 - Math.cos(scrollY * 0.0009) * 25;
  const blob2Y = 65 + Math.sin(scrollY * 0.0013) * 20;

  const blob3X = 50 + Math.sin(scrollY * 0.0007 + 2) * 30;
  const blob3Y = 50 + Math.cos(scrollY * 0.0011 + 1) * 25;

  const bgStyle = {
    background: `
      radial-gradient(
        circle at ${blob1X}% ${blob1Y}%,
        rgba(229, 9, 20, ${0.08 + Math.min(0.12, scrollY / 4000)}),
        transparent 55%
      ),
      radial-gradient(
        circle at ${blob2X}% ${blob2Y}%,
        rgba(150, 0, 40, ${0.10 + Math.min(0.08, scrollY / 5000)}),
        transparent 60%
      ),
      radial-gradient(
        circle at ${blob3X}% ${blob3Y}%,
        rgba(80, 0, 20, ${0.15 + Math.min(0.10, scrollY / 6000)}),
        transparent 65%
      )
    `
  };

  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() =>
        document
          .getElementById(location.hash.slice(1))
          ?.scrollIntoView()
      );
    }
  }, [location.hash]);

  const displayName =
    user?.name ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "";

  return (
    <div className="landing nw-home">

      <div className="background"></div>
      <div className="background-overlay"></div>
      <div className="red-glow"></div>
      <div className="scroll-bg-layer" style={bgStyle} />

      <SiteHeader user={user} homeIntro={introDone} />

      <section
        className="hero main-hero"
        style={{
          gridTemplateColumns: "1fr",
          minHeight: "100vh",
          position: "relative",
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >

        <h1
          className={`hero-logo-reveal ${introDone ? "active" : ""} ${isLocked ? "locked" : ""}`}
          onMouseLeave={handleTitleLeave}
        >

          {LETTERS.map((l, i) => {
            const isOtherHovered =
              isHovering && hoveredIdx !== i;

            const isThisHovered =
              isHovering && hoveredIdx === i;

            const style = getLetterStyle(i);

            return (
              <span
                key={i}
                className={`letter-block ${isOtherHovered ? "collapsed" : ""} ${isThisHovered ? "expanded" : ""}`}
                onMouseEnter={() => handleLetterEnter(i)}
                style={{
                  transform: style.transform,
                  opacity: style.opacity
                }}
              >
                <span className="letter-char">
                  {l.char}
                </span>

                <span className="letter-rest">
                  {l.rest}
                </span>
              </span>
            );
          })}

        </h1>

        {isHovering && (
          <p key={hoveredIdx} className="letter-desc">
            {LETTERS[hoveredIdx].desc}
          </p>
        )}

        <p
          style={{
            position: "absolute",
            top: "70vh",
            maxWidth: "600px",
            textAlign: "center",
            fontSize: "1.05rem",
            lineHeight: "1.8",
            color: "rgba(255,255,255,0.5)",
            opacity:
              introDone && !isLocked && !isHovering
                ? 1
                : 0,
            transform: `translateY(${introDone ? 0 : 20}px) translateY(-${scrollY * 0.4}px)`,
            transition:
              "opacity 0.6s ease, transform 1s cubic-bezier(0.19,1,0.22,1)",
            pointerEvents: "none",
            zIndex: 5
          }}
        >
          A cinematic current-affairs platform for understanding
          climate change, protests, education controversies,
          historical events, geography, ecology and world conflicts.
        </p>

        <div
          style={{
            position: "absolute",
            bottom: "40px",
            opacity:
              introDone && !isLocked && !isHovering
                ? 1
                : 0,
            transition: "opacity 0.6s ease",
            pointerEvents: "none"
          }}
        >
          <span
            style={{
              fontSize: "10px",
              letterSpacing: "3px",
              color: "rgba(255,255,255,0.4)"
            }}
          >
            SCROLL TO EXPLORE
          </span>
        </div>

      </section>

      <div
        className="mp-ticker"
        aria-label="Latest retrieved news"
      >

        <div className="mp-ticker-track">

          {(
            tickerItems.length
              ? [...tickerItems, ...tickerItems]
              : [
                  feed.loading
                    ? "Retrieving latest news…"
                    : "News feed unavailable — retry below"
                ]
          ).map((item, i) => (
            <span key={i} className="mp-ticker-item">
              {item}
            </span>
          ))}

        </div>

      </div>

      <section
        className="mp-section nw-tools"
        id="latest"
      >

        <div className="sectionhead">

          <div>
            <div className="eyebrow">
              THE NOWLINE BRIEFING
            </div>

            <h2>Latest stories. Real sources.</h2>

            <p>
              NewsAPI headlines with original publisher links
              and timestamps.
            </p>
          </div>

          <Link className="outline" to="/news">
            Search & explore all news →
          </Link>

        </div>

        <div className="homequick">

          <Link to="/live" className="outline">
            ● Crisis desk & disaster map
          </Link>

          <Link
            to="/account/saved?tab=bookmarks"
            className="outline"
          >
            Bookmarks ({saved.bookmarks.length})
          </Link>

          <Link
            to="/account/saved?tab=favorites"
            className="outline"
          >
            Favourites ({saved.favorites.length})
          </Link>

          <Link
            to="/account/donations"
            className="outline"
          >
            Donation history
          </Link>

          <button
            className="outline"
            onClick={feed.retry}
          >
            Refresh feed
          </button>

        </div>

        <FeedStatus data={feed.data} />

        {feed.loading ? (
          <Loading />
        ) : feed.error ? (
          <ErrorState {...feed} />
        ) : (
          <ArticleGrid
            articles={feed.data?.articles?.slice(0, 6)}
          />
        )}

      </section>

      <ScrollSnapSection />

      <section
        className="mp-section nw-tools"
        id="donate"
      >

        <div className="sectionhead">

          <div>

            <div className="eyebrow">
              RELIEF & DONATION DESK
            </div>

            <h2>Turn awareness into action.</h2>

            <p>
              Support responsible relief.
              Test payments are not real donations.
            </p>

          </div>

        </div>

        <div className="reliefgrid">

          <div className="panel">

            <h3>Transparent contribution records</h3>

            <p>
              Totals include only server-verified captured
              payments, separated by test and live mode.
            </p>

            {totals.loading ? (

              <Loading text="Reading totals…" />

            ) : totals.error ? (

              <ErrorState {...totals} />

            ) : (

              <div className="metricgrid two">

                <div className="metric">

                  <small>Test payments</small>

                  <strong>
                    {money(
                      totals.data?.find(
                        x => x.mode === 'test'
                      )?.total || 0
                    )}
                  </strong>

                  <small>Simulated funds</small>

                </div>

                <div className="metric">

                  <small>Live payments</small>

                  <strong>
                    {money(
                      totals.data?.find(
                        x => x.mode === 'live'
                      )?.total || 0
                    )}
                  </strong>

                  <small>Not evidence of aid delivery</small>

                </div>

              </div>

            )}

            <p>
              {pay.data?.partner
                ? 'Configured partner: ' + pay.data.partner
                : 'No relief partner configured. Coursework demonstration.'}
            </p>

            <Link className="outline" to="/donate">
              Open relief desk
            </Link>

          </div>

          <div className="qrpanel">

            <strong>Support the relief desk</strong>

            <small>
              Open our Cashfree sandbox checkout from the
              donation page. Test payments do not deduct
              real money.
            </small>

            <Link className="btn" to="/donate">
              Donate Now →
            </Link>

          </div>

        </div>

      </section>

      <SiteFooter />

    </div>
  );
}

export default MainPage;
