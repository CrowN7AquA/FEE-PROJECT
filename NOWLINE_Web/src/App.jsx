import React, { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate, useLocation, Navigate } from "react-router-dom";
import { useApp } from "./hooks";
import { Protected } from "./components";
import { SiteHeader,SiteFooter,DonateNav,ProfileMenu } from "./SiteChrome";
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
    useEffect(() => { if (!location.hash) window.scrollTo(0, 0); }, [location.pathname]);
    if (!ready) return <div className="loading"><div className="loader"/><p>LOADING NOWLINE...</p></div>;
    return <><Suspense fallback={<div className="loading"><p>LOADING NOWLINE...</p></div>}><Routes>
        <Route path="/" element={user ? <Navigate to="/home" replace/> : <LandingPage user={user}/>}/>
        <Route path="/login" element={<LandingPage user={user}/>}/>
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

function FeaturePage({children}) {const {user}=useApp(); return <div className="landing nw-feature-page"><div className="background"/><div className="background-overlay"/><div className="red-glow"/><SiteHeader user={user}/><main className="nw-tools">{children}</main><SiteFooter/></div>}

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
function LegalHeader(){const {user}=useApp();return <SiteHeader user={user}/>;}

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
    const [loginPrompt, setLoginPrompt] = useState("");
    const [topicsOpen, setTopicsOpen] = useState(false);
    const isLogin = mode === "login";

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
        if (topicId === "donate") { navigate("/donate"); return; }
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
        e.preventDefault(); setMessage("");
        if (!isLogin && password !== confirmPassword) { setMessage("Passwords do not match."); return; }
        setLoading(true);
        try {
            await signIn(isLogin ? "login" : "register", {name,email,password,remember});
            const from=location.state?.from;
            navigate(typeof from==="string" && from.startsWith("/") && !from.startsWith("//") ? from : "/home", {replace:true});
        } catch(error) { setMessage(error.message); }
        finally {setLoading(false);}
    }
    function handleProviderLogin(){setMessage("Google and Apple sign-in are unavailable in this MySQL edition. Use email and password.");}
    function forgotPassword(){setMessage("Email password reset is not configured. Contact Support for account assistance.");}
    function handleCantSignIn(){setMessage("Check your email and password, or contact Support.");}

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
                                <button className={isLogin ? "active" : ""} onClick={() => setMode("login")}>Sign in</button>
                                <button className={!isLogin ? "active" : ""} onClick={() => setMode("register")}>Create account</button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {!isLogin && (
                                <div className="input-group">
                                    <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder=" " required />
                                    <label>Full Name</label>
                                </div>
                            )}

                            <div className="input-group">
                                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder=" " required />
                                <label>Email address</label>
                            </div>
