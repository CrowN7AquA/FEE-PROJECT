import React, { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate, useLocation, Navigate } from "react-router-dom";
import { useApp } from "./hooks";
import { Protected } from "./components";
import { api } from "./api";
import { PasswordChecklist, AuthLinkPage } from "./AuthUI";
import { strongPassword, passwordMessage } from "../shared/password.js";
import { SiteHeader, SiteFooter, DonateNav, ProfileMenu } from "./SiteChrome";
import { lazy, Suspense } from "react";

const Donate = lazy(() => import("./Donate"));
const Account = lazy(() => import("./Account"));
const News = lazy(() => import("./NewsPages").then(m => ({ default: m.News })));
const Story = lazy(() => import("./NewsPages").then(m => ({ default: m.Story })));

import MainPage from "./MainPage";
import AboutPage from "./AboutPage";
import LiveCoveragePage from "./LiveCoveragePage";

const topics = [
    {
        id: "truth",
        name: "TRUTH",
        title: "Uniting the Nation",
        text: "Verified, unbiased reporting that cuts through the noise — because a nation informed by truth stands together.",
        image: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1400&q=85"
    },
    {
        id: "rescue",
        name: "RESCUE",
        title: "Saving the Survivors",
        text: "Follow official natural-event observations and published relief coverage for earthquakes, floods and other disasters.",
        image: "https://images.unsplash.com/photo-1544027993-37dbfe43562a?auto=format&fit=crop&w=1400&q=85"
    },
    {
        id: "live",
        name: "LIVE 24/7",
        title: "Coverage That Never Sleeps",
        text: "Follow published reports from crisis zones, disaster sites, and global summits — with source links and publication times.",
        image: "https://images.unsplash.com/photo-1586339949916-3e9457bef6d3?auto=format&fit=crop&w=1400&q=85"
    },
    {
        id: "donate",
        name: "DONATE",
        title: "Give. Rebuild. Restore.",
        text: "Explore relief contributions through a transparent payment record and a verified partner when configured.",
        image: "https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=1400&q=85"
    }
];

const DROPDOWN_TOPICS = ["World", "Science", "Economy", "Climate"];

export default function App() {
    const { user, ready, authError, toast } = useApp();
    const location = useLocation();

    useEffect(() => {
        if (!location.hash) window.scrollTo(0, 0);
    }, [location.pathname]);

    if (!ready) return <div className="loading"><div className="loader"/><p>LOADING NOWLINE...</p></div>;

    return <><Suspense fallback={<div className="loading"><p>LOADING NOWLINE...</p></div>}><Routes>
        <Route path="/" element={user ? <Navigate to="/home" replace/> : <LandingPage user={user}/>}/>
        <Route path="/login" element={<LandingPage user={user}/>}/>
        <Route path="/auth/verify-email" element={<FeaturePage><AuthLinkPage key="verify" purpose="verify"/></FeaturePage>}/>
        <Route path="/auth/reset-password" element={<FeaturePage><AuthLinkPage key="reset" purpose="reset"/></FeaturePage>}/>
        <Route path="/home" element={user ? <MainPage user={user}/> : <Navigate to="/login" state={{from:'/home'}} replace/>}/>
        <Route path="/MainPage" element={<Navigate to="/home" replace/>}/>
        <Route path="/about" element={<AboutPage user={user}/>}/>
        <Route path="/live" element={user ? <LiveCoveragePage user={user}/> : <Navigate to="/login" state={{from:'/live'}} replace/>}/>
        <Route path="/news" element={<FeaturePage><News/></FeaturePage>}/>
        <Route path="/news/:id" element={<FeaturePage><Story/></FeaturePage>}/>
        <Route path="/donate" element={<FeaturePage><Donate/></FeaturePage>}/>
        <Route element={<Protected/>}><Route path="/account/*" element={<FeaturePage><Account/></FeaturePage>}/></Route>
        <Route path="/privacy" element={<LegalPage title="Privacy Notice" sections={privacyContent}/>}/>
        <Route path="/terms" element={<LegalPage title="Terms of Service" sections={termsContent}/>}/>
        <Route path="/cookies" element={<LegalPage title="Cookie Preferences" sections={cookiesContent}/>}/>
        <Route path="/support" element={<LegalPage title="Support" sections={supportContent}/>}/>
        <Route path="*" element={<FeaturePage><section className="wrap section"><h1>404 — Page not found</h1><Link to="/">Back to NOWLINE</Link></section></FeaturePage>}/>
    </Routes></Suspense>{authError && <div className="login-toast" role="alert">{authError}</div>}{toast && <div className="login-toast" role="status">{toast}</div>}</>;
}

function FeaturePage({children}) {
    const {user} = useApp();
    return <div className="landing nw-feature-page"><div className="background"/><div className="background-overlay"/><div className="red-glow"/><SiteHeader user={user}/><main className="nw-tools">{children}</main><SiteFooter/></div>;
}

const privacyContent = [
    {h:"1. What we collect",p:"Name, email, password hash, saved articles, donation records and signed-in coverage interactions are stored in MySQL. Card details are handled by Cashfree, not NOWLINE."},
    {h:"2. How we use it",p:"We use these records to manage accounts, saved stories, payment status and coverage history. News is supplied by NewsAPI."},
    {h:"3. Your data",p:"For account or data questions, contact the project team through Support."}
];

const termsContent = [
    {h:"1. News and sources",p:"News summaries may be delayed or incomplete. Read the original publisher and official emergency guidance. NOWLINE is not an emergency service."},
    {h:"2. Donations",p:"Test payments do not transfer real funds. Live payments require an approved merchant and verified relief partner. A payment record does not confirm delivery to beneficiaries."},
    {h:"3. Responsible use",p:"Do not use the platform to spread false crisis reports or misleading fundraising claims."}
];

const cookiesContent = [
    {h:"Essential session cookie",p:"An HTTP-only cookie maintains your login. Sign out to end the session."},
    {h:"Optional tracking",p:"NOWLINE does not implement optional analytics or advertising cookies. Cashfree may use its own cookies when checkout opens."},
    {h:"How to manage",p:"Manage cookies through your browser. Blocking essential cookies prevents login."}
];

const supportContent = [
    {h:"Reader support",p:"Contact the project team at kaurgulmehak23@gmail.com for coursework account and reading questions."},
    {h:"Payment support",p:"Check donation history and payment status before retrying a pending contribution."},
    {h:"Emergency assistance",p:"For urgent help, contact local emergency services or an independently verified relief organization."}
];

function LegalPage({ title, sections }) {
    return (
        <div className="landing nw-legal"><div className="background"/><div className="background-overlay"/><div className="red-glow"/><LegalHeader/><div className="legal-page">
            <div className="legal-inner">
                <Link to="/" className="legal-back">← BACK TO NOWLINE</Link>
                <span className="legal-eyebrow">NOWLINE · LEGAL</span>
                <h1>{title}</h1>
                <p className="legal-updated">Last updated: 2026</p>
                <div className="legal-body">
                    {sections.map((s, i) => (
                        <div key={i} className="legal-section">
                            <h2>{s.h}</h2>
                            <p>{s.p}</p>{title==='Support' && i===0 && <a className="outline" href="mailto:kaurgulmehak23@gmail.com">Email project support ↗</a>}{title==='Support' && i===1 && <Link to="/account/donations">Open donation history →</Link>}
                        </div>
                    ))}
                </div>
            </div>
        </div><SiteFooter/></div>
    );
}

function LegalHeader() {
    const {user} = useApp();
    return <SiteHeader user={user}/>;
}

function LandingPage({ user }) {
    const { signIn, notify } = useApp();
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;

    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [showResend, setShowResend] = useState(false);
    const [loginPrompt, setLoginPrompt] = useState("");
    const [topicsOpen, setTopicsOpen] = useState(false);
    const isLogin = mode === "login";

    useEffect(() => {
    function handlePageShow(event) {
        if (event.persisted) {
            setLoading(false);
        }
    }

    window.addEventListener("pageshow", handlePageShow);

    return () => {
        window.removeEventListener("pageshow", handlePageShow);
    };
}, []);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const error = params.get('authError');
        if (error) setMessage(error);
        else if (params.get('authNotice') === 'deleted')
            setMessage('Your account has been deleted.');
    }, [location.search]);

    const [scrollY, setScrollY] = useState(0);

    useEffect(() => {
        const onScroll = () => setScrollY(window.scrollY);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (!loginPrompt) return;
        const t = setTimeout(() => setLoginPrompt(""), 2500);
        return () => clearTimeout(t);
    }, [loginPrompt]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (!event.target.closest(".topics")) setTopicsOpen(false);
        }
        document.addEventListener("click", handleClickOutside);
        return () => document.removeEventListener("click", handleClickOutside);
    }, []);

    function handleStoryClick(topicId) {
        if (topicId === "donate") {
            navigate("/donate");
            return;
        }

        if (user) {
            navigate(topicId === "live" || topicId === "rescue" ? "/live" : "/home");
        } else {
            setLoginPrompt("Sign in to read the full story →");
            window.scrollTo({ top: 0, behavior: "smooth" });

            setTimeout(() => {
                const emailInput = document.querySelector('.auth-card input[type="email"]');
                if (emailInput) emailInput.focus();
            }, 500);
        }
    }

    function handleProtectedNav(e, path, promptText) {
        if (user) return;

        e.preventDefault();
        setLoginPrompt(promptText);
        window.scrollTo({ top: 0, behavior: "smooth" });

        setTimeout(() => {
            const emailInput = document.querySelector('.auth-card input[type="email"]');
            if (emailInput) emailInput.focus();
        }, 500);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setMessage("");

        if (!isLogin && password !== confirmPassword) {
            setMessage("Passwords do not match.");
            return;
        }

        if (!isLogin && !strongPassword(password)) {
            setMessage(passwordMessage);
            return;
        }

        setLoading(true);

        try {
            const result = await signIn(isLogin ? "login" : "register", {
                name, email, password, remember
            });

            if (result.verificationRequired) {
                setMessage(result.message);
                setMode('login');
                setPassword('');
                setConfirmPassword('');
                return;
            }

            const from = location.state?.from;

            navigate(
                typeof from === "string" && from.startsWith("/") && !from.startsWith("//")
                    ? from
                    : "/home",
                { replace: true }
            );

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleProviderLogin(provider) {
        setLoading(true);
        setMessage('');

        try {
            const d = await api('/auth/oauth/' + provider + '/start', {
                method: 'POST',
                body: { remember }
            });

            window.location.assign(d.url);

        } catch (e) {
            setMessage(e.message);
            setLoading(false);
        }
    }

    async function sendAuthEmail(endpoint) {
        if (!email.trim()) {
            setMessage('Enter your email address first.');
            document.querySelector('.auth-card input[type="email"]')?.focus();
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            const d = await api('/auth/' + endpoint, {
                method: 'POST',
                body: { email }
            });

            setMessage(d.message);

        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoading(false);
        }
    }

    async function forgotPassword() {
        if (loading) return;
        await sendAuthEmail('forgot-password');
        setShowResend(true);
    }

    const heroOpacity = Math.max(0, 1 - scrollY / 500);
    const heroTranslate = Math.min(scrollY * 0.15, 60);

    return (
        <div className="landing nw-login">
            <div className="background"></div>
            <div className="background-overlay"></div>
            <div className="red-glow"></div>

            <header className="navbar">
                <Link to={user ? "/home" : "/"} className="logo">
                    <span className="logo-box">N</span> NOWLINE
                </Link>

                <nav>
                    {user && (
                        <div className="topics" onMouseEnter={() => setTopicsOpen(true)} onMouseLeave={() => setTopicsOpen(false)}>
                            <button className="topics-btn">TOPICS <span className="caret">▾</span></button>

                            {topicsOpen && (
                                <div className="topics-menu">
                                    {DROPDOWN_TOPICS.map(t => (
                                        <a key={t} href={`/home#${t.toLowerCase()}`}>{t}</a>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <Link
                        to="/home"
                        className={currentPath === "/home" ? "nav-active" : ""}
                        onClick={(e) => handleProtectedNav(e, "/home", "Sign in to read stories →")}
                    >STORIES</Link>

                    <Link
                        to="/about"
                        className={currentPath === "/about" ? "nav-active" : ""}
                    >ABOUT</Link>

                    <Link
                        to="/live"
                        className={`live ${currentPath === "/live" ? "nav-active" : ""}`}
                        onClick={(e) => handleProtectedNav(e, "/live", "Sign in to watch live →")}
                    ><span></span> LIVE</Link>

                    <DonateNav/>
                </nav>

                {user && <ProfileMenu user={user}/>}
            </header>

            <section className="hero">
                <div
                    className="hero-content"
                    style={{
                        opacity: heroOpacity,
                        transform: `translateY(-${heroTranslate}px)`,
                        transition: "opacity 0.15s linear, transform 0.15s linear"
                    }}
                >
                    <div className="eyebrow">
                        <span></span> CURRENT AFFAIRS · SLOW NEWS · REAL CONTEXT
                    </div>

                    <h1>
                        KNOW WHAT <br />
                        <span>HAPPENED.</span> <br />
                        UNDERSTAND WHY.
                    </h1>

                    <ul className="hero-bullets">
                        <li><strong>Wars · Quakes · Floods</strong> — published reporting and source links</li>
                        <li>Climate alerts, data leaks & disaster intelligence from published sources</li>
                        <li>Direct routes to <strong>verified donation drives</strong> and relief orgs</li>
                        <li><strong>Slow news. Real context. Zero noise.</strong></li>
                    </ul>
                </div>

                <div className="auth-area">
                    <div className="auth-glow"></div>

                    <div className="auth-card">
                        <div className="top-red"></div>

                        <div className="auth-header">
                            <small>SECURE ACCESS</small>

                            <h2>{isLogin ? "Welcome back" : "Create Account"}</h2>

                            <div className="tabs">
                                <button
                                    className={isLogin ? "active" : ""}
                                    disabled={loading}
                                    onClick={() => setMode("login")}
                                >
                                    Sign in
                                </button>

                                <button
                                    className={!isLogin ? "active" : ""}
                                    disabled={loading}
                                    onClick={() => {
                                        setMode("register");
                                        setShowResend(false);
                                    }}
                                >
                                    Create account
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {!isLogin && (
                                <div className="input-group">
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                        placeholder=" "
                                        required
                                    />
                                    <label>Full Name</label>
                                </div>
                            )}

                            <div className="input-group">
                                <input
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    placeholder=" "
                                    required
                                />
                                <label>Email address</label>
                            </div>

                            <div className="input-group">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder=" "
                                    minLength={isLogin ? 1 : 8}
                                    maxLength={128}
                                    autoComplete={isLogin ? "current-password" : "new-password"}
                                    required
                                />

                                <label>Password</label>

                                <button
                                    type="button"
                                    className="show-btn"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? "HIDE" : "SHOW"}
                                </button>
                            </div>

                            {!isLogin && (
                                <div className="input-group">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        value={confirmPassword}
                                        onChange={e => setConfirmPassword(e.target.value)}
                                        placeholder=" "
                                        minLength="8"
                                        maxLength={128}
                                        autoComplete="new-password"
                                        required
                                    />

                                    <label>Confirm Password</label>
                                </div>
                            )}

                            {!isLogin && <PasswordChecklist password={password}/>}

                            <div className="options">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={remember}
                                        onChange={e => setRemember(e.target.checked)}
                                    />
                                    Remember me
                                </label>
                            </div>

                            <div className="providers" style={{ gridTemplateColumns: "minmax(0, 1fr)", justifyItems: "center" }}>
                                <button
                                    type="button"
                                    className="google"
                                    style={{ width: "calc((100% - 10px) / 2)" }}
                                    aria-label="Sign in with Google"
                                    disabled={loading}
                                    onClick={() => handleProviderLogin("google")}
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.17 21.32 7.23 24 12 24z"/>
                                        <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.18C.43 8.13 0 9.87 0 12s.43 3.87 1.18 5.39l4.09-3.15z"/>
                                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.17 2.68 1.18 6.61l4.09 3.15c.95-2.85 3.6-4.96 6.73-4.96z"/>
                                    </svg>

                                    Google
                                </button>

                            </div>

                            <div className="submit-wrapper">
                                <button
                                    type="submit"
                                    className={loading ? "submit loading" : "submit"}
                                    disabled={loading}
                                >
                                    →
                                </button>
                            </div>
                        </form>

                        {isLogin && (
                            <div className="bottom-auth">
                                <button
                                    type="button"
                                    onClick={forgotPassword}
                                    className="forgot-link"
                                    disabled={loading}
                                >
                                    Forgot password?
                                </button>

                                {showResend && (
                                    <button
                                        type="button"
                                        className="forgot-link"
                                        disabled={loading}
                                        onClick={() => sendAuthEmail('resend-verification')}
                                    >
                                        Resend verification email
                                    </button>
                                )}
                            </div>
                        )}

                        <p className="message" role="status">{message}</p>
                    </div>
                </div>
            </section>

            <section className="stories" id="stories">
                <div className="section-top pillar-top">
                    <div>
                        <span>FROM AWARENESS TO ACTION</span>
                        <h2>EVERY HAND MATTERS, EVERY LIFE COUNTS !!!</h2>
                    </div>

                    <small>TRUTH · RESCUE · RELIEF</small>
                </div>

                <br></br>

                <div className="story-grid">
                    {topics.map(topic => (
                        <div
                            className="story-card"
                            key={topic.id}
                            onClick={() => handleStoryClick(topic.id)}
                            style={{ cursor: "pointer" }}
                        >
                            <div className="story-image" style={{ backgroundImage: `url(${topic.image})` }}></div>
                            <div className="story-overlay"></div>

                            <div className="story-content">
                                <span className="story-tag">{topic.name}</span>

                                <h3>{topic.title}</h3>
                                <p>{topic.text}</p>

                                <span className="read-prompt">
                                    {user ? "Read briefing →" : "Sign in to read →"}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {loginPrompt && (
                <div className="login-toast">
                    {loginPrompt}
                </div>
            )}

            <SiteFooter />
        </div>
    );
}