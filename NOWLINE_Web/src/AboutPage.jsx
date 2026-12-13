import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useApp } from "./hooks";
import { SiteHeader, SiteFooter } from "./SiteChrome";

import heroBgImg from "./hero bg image.jpg";
import warConflictImg from "./War and Conflict.jpg";
import disasterResponseImg from "./Disasater Response.jpg";
import arcticIceImg from "./willian-justen-de-vasconcellos-LzwNq8DVQzs-unsplash.jpg";
import crisisMapImg from "./kelsey-knight-SFRw5GChoLA-unsplash.jpg";
import platformArchitectBgImg from "./Screenshot 2026-10-24 225302.png";

const DROPDOWN_TOPICS = ["World", "Science", "Economy", "Climate"];

export default function AboutPage({ user }) {
  const {logout,notify}=useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [activeLog, setActiveLog] = useState(0);
  const [hoveredPrinciple, setHoveredPrinciple] = useState(null);
  const [hoveredLog, setHoveredLog] = useState(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (!event.target.closest('.topics')) setTopicsOpen(false);
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  async function handleLogout() {
    try {
      await logout();
      navigate("/");
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  }

  const platformLogs = [
    {
      version: "INQUIRY 01",
      title: "General Mailbox",
      short: "For reader feedback, story tips, or general messages.",
      details: "Have a local story, a correction, or feedback on our coverage? Email us at kaurgulmehak23@gmail.com. We read every message and aim to reply within 48 hours."
    },
    {
      version: "INQUIRY 02",
      title: "Report a Crisis",
      short: "For published coverage — wars, earthquakes, floods, and disaster zones.",
      details: "Follow published reports and official hazard sources. For emergency assistance, contact local emergency services or an independently verified relief organization."
    },
    {
      version: "INQUIRY 03",
      title: "Start a Donation Drive",
      short: "For NGOs, volunteers, and citizens raising relief funds.",
      details: "Want to fundraise for war-affected families, earthquake relief, or flood victims? Contact the project team to discuss coverage. Public fundraising requires independently verified partners and merchant approval."
    }
  ];

  const principles = [
    {
      num: "01",
      title: "Conflict first",
      text: "Wars, armed conflicts, and geopolitical crises are our top priority — source-linked published reporting before the noise.",
      image: warConflictImg
    },
    {
      num: "02",
      title: "Disaster response",
      text: "Earthquakes, floods and climate emergencies — source-linked updates and relief information.",
      image: disasterResponseImg
    },
    {
      num: "03",
      title: "Climate & beyond",
      text: "From El Niño patterns to data leaks and long-term climate shifts — the slow crises that reshape our world.",
      image: arcticIceImg
    }
  ];

  return (
    <div style={{
      background: "transparent",
      minHeight: "100vh",
      color: "#fff",
      fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      position: "relative",
      overflowX: "hidden"
    }}>

      <div className="background"></div>
      <div className="background-overlay"></div>
      <div className="red-glow"></div>

      {/* HERO BACKGROUND IMAGE BLEND */}
      <div style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: "85%",
        height: "820px",
        pointerEvents: "none",
        zIndex: 0,
        overflow: "hidden"
      }}>
        <div style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url(${heroBgImg})`,
          backgroundSize: "cover",
          backgroundPosition: "center right",
          opacity: 0.85,
          mixBlendMode: "screen"
        }}></div>
        <div style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to right, #000 0%, #000 20%, rgba(0,0,0,0.65) 50%, rgba(0,0,0,0.15) 80%, transparent 100%)"
        }}></div>
        <div style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to bottom, transparent 65%, #000 100%)"
        }}></div>
      </div>

      <SiteHeader user={user} style={{position:"relative",zIndex:10}}/>

      {/* HERO SECTION */}
      <section className="nw-about-reveal" style={{ position: "relative", zIndex: 1, padding: "7rem 6% 4rem", maxWidth: "900px" }}>
        <p style={{
          color: "#e50914",
          fontWeight: "600",
          letterSpacing: "3px",
          fontSize: "0.75rem",
          marginBottom: "1.2rem"
        }}>
          ABOUT NOWLINE
        </p>
        <h1 style={{
          fontSize: "clamp(2.2rem, 5vw, 3.8rem)",
          lineHeight: "1.15",
          fontWeight: "700",
          margin: "0 0 1.5rem 0",
          letterSpacing: "-1.5px",
          color: "#fff"
        }}>
          Wars. Quakes. Floods.<br />
          <span style={{ color: "#e50914" }}>Real-world impact.</span>
        </h1>
        <p style={{
          fontSize: "1.1rem",
          color: "#999",
          lineHeight: "1.7",
          maxWidth: "620px",
          margin: 0
        }}>
          Nowline tracks the crises shaping our world right now — armed conflicts, earthquakes, floods, El Niño disruptions, and major data leaks — and connects readers to relief information and a transparent donation desk when configured.
        </p>
      </section>

      {/* IMPACT METRICS BAR */}
      <section style={{ position: "relative", zIndex: 1, padding: "0 6% 4rem" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1.5rem",
          maxWidth: "900px",
          padding: "2rem",
          borderRadius: "16px",
          background: "rgba(20, 20, 20, 0.6)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          backdropFilter: "blur(10px)"
        }}>
          <div>
            <h4 style={{ fontSize: "1.8rem", fontWeight: "800", color: "#fff", margin: "0 0 0.2rem 0" }}>24 / 7</h4>
            <p style={{ fontSize: "0.8rem", color: "#888", margin: 0, letterSpacing: "0.5px", textTransform: "uppercase" }}>On-demand coverage</p>
          </div>
          <div>
            <h4 style={{ fontSize: "1.8rem", fontWeight: "800", color: "#e50914", margin: "0 0 0.2rem 0" }}>SOURCE</h4>
            <p style={{ fontSize: "0.8rem", color: "#888", margin: 0, letterSpacing: "0.5px", textTransform: "uppercase" }}>Linked News Reports</p>
          </div>
          <div>
            <h4 style={{ fontSize: "1.8rem", fontWeight: "800", color: "#fff", margin: "0 0 0.2rem 0" }}>Direct</h4>
            <p style={{ fontSize: "0.8rem", color: "#888", margin: 0, letterSpacing: "0.5px", textTransform: "uppercase" }}>Relief information</p>
          </div>
        </div>
      </section>

      {/* LIVE CRISIS TRACKER PREVIEW SECTION */}
      <section style={{ position: "relative", zIndex: 1, padding: "0 6% 4rem" }}>
        <div style={{
          position: "relative",
          maxWidth: "900px",
          borderRadius: "24px",
          overflow: "hidden",
          border: "1px solid rgba(229, 9, 20, 0.3)",
          boxShadow: "0 20px 50px rgba(229, 9, 20, 0.15)"
        }}>
          <div style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url(${crisisMapImg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.3,
            filter: "brightness(0.9) contrast(110%)"
          }}></div>
          <div style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(90deg, rgba(10,10,10,0.95) 0%, rgba(10,10,10,0.8) 50%, rgba(10,10,10,0.6) 100%)"
          }}></div>

          <div style={{ position: "relative", zIndex: 2, padding: "3.5rem 3rem", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "2rem" }}>
            <div style={{ maxWidth: "480px" }}>
              <span style={{
                fontSize: "0.75rem",
                color: "#e50914",
                fontWeight: "800",
                letterSpacing: "3px",
                display: "block",
                marginBottom: "0.75rem"
              }}>
                LIVE OPERATIONS ENGINE
              </span>
              <h3 style={{
                fontSize: "1.8rem",
                fontWeight: "900",
                color: "#fff",
                marginBottom: "1rem",
                letterSpacing: "-0.5px",
                lineHeight: "1.2"
              }}>
                Beyond the headline. Crisis intelligence.
              </h3>
              <p style={{
                fontSize: "0.95rem",
                color: "#aaa",
                margin: 0,
                lineHeight: "1.6"
              }}>
                Our tracking grid displays published news and official natural-event observations, with links to sources and relief information.
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", minWidth: "200px" }}>
              <Link
                to="/live"
                className="crisis-pill"
                onClick={(e) => { if (!user) { e.preventDefault(); navigate("/"); } }}
                style={{ justifyContent: "center" }}
              >
                <span className="pill-dot"></span> LIVE DATA FEED
              </Link>

              <Link
                to="/donate"
                className="crisis-pill crisis-pill-donate"
                style={{ justifyContent: "center" }}
              >
                <span className="pill-heart">❤</span> DONATE NOW
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CORE PILLARS */}
      <section style={{ position: "relative", zIndex: 1, padding: "2rem 6% 4rem" }}>
        <p style={{
          color: "#e50914",
          fontWeight: "600",
          letterSpacing: "3px",
          fontSize: "0.75rem",
          marginBottom: "0.5rem"
        }}>
          OUR CORE PILLARS
        </p>
        <h2 style={{
          fontSize: "1.6rem",
          fontWeight: "700",
          margin: "0 0 3rem 0",
          letterSpacing: "-0.5px"
        }}>
          How we cover the world.
        </h2>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "2.5rem",
          maxWidth: "1000px"
        }}>
          {principles.map((p, idx) => (
            <div
              key={idx}
              onMouseEnter={() => setHoveredPrinciple(idx)}
              onMouseLeave={() => setHoveredPrinciple(null)}
              style={{
                position: "relative",
                cursor: "default",
                padding: "2rem 1.8rem",
                borderRadius: "50%",
                background: hoveredPrinciple === idx
                  ? "radial-gradient(circle at center, rgba(229,9,20,0.18) 0%, rgba(229,9,20,0.06) 55%, transparent 75%)"
                  : "transparent",
                boxShadow: hoveredPrinciple === idx
                  ? "0 10px 40px rgba(229,9,20,0.25)"
                  : "none",
                transition: "all 0.4s ease",
                transform: hoveredPrinciple === idx ? "scale(1.05)" : "scale(1)",
                aspectRatio: "1 / 1",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                textAlign: "center",
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.12)"
              }}
            >
              <div style={{
                position: "absolute",
                inset: 0,
                backgroundImage: `url(${p.image})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: hoveredPrinciple === idx ? 0.75 : 0,
                filter: "brightness(1.05) contrast(115%)",
                transition: "opacity 0.4s ease, transform 0.4s ease, filter 0.4s ease",
                transform: hoveredPrinciple === idx ? "scale(1.1)" : "scale(1)",
                zIndex: 0
              }}></div>

              <div style={{
                position: "absolute",
                inset: 0,
                background: hoveredPrinciple === idx
                  ? "radial-gradient(circle at center, rgba(10,10,10,0.45) 0%, rgba(10,10,10,0.82) 100%)"
                  : "transparent",
                transition: "background 0.4s ease",
                zIndex: 1
              }}></div>

              <div style={{ position: "relative", zIndex: 2 }}>
                <div style={{
                  fontSize: hoveredPrinciple === idx ? "2.6rem" : "2rem",
                  fontWeight: "900",
                  color: "#e50914",
                  lineHeight: 1,
                  letterSpacing: "-1px",
                  marginBottom: "0.9rem",
                  fontFamily: "'Inter', sans-serif",
                  transition: "font-size 0.35s ease"
                }}>
                  {p.num}
                </div>

                <h3 style={{
                  fontSize: hoveredPrinciple === idx ? "1.15rem" : "1.05rem",
                  fontWeight: "700",
                  margin: "0 0 0.7rem 0",
                  color: "#fff",
                  textShadow: hoveredPrinciple === idx ? "0 2px 8px rgba(0,0,0,0.8)" : "none",
                  letterSpacing: "-0.2px",
                  transition: "all 0.35s ease"
                }}>{p.title}</h3>

                <p style={{
                  color: hoveredPrinciple === idx ? "#e0e0e0" : "#888",
                  textShadow: hoveredPrinciple === idx ? "0 1px 6px rgba(0,0,0,0.9)" : "none",
                  fontSize: "0.82rem",
                  lineHeight: "1.55",
                  margin: 0,
                  maxWidth: "220px",
                  transition: "color 0.35s ease"
                }}>{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TEAM & CONTACT SECTION */}
      <section style={{
        position: "relative",
        zIndex: 1,
        padding: "4rem 6%",
        borderTop: "1px solid rgba(255,255,255,0.05)"
      }}>
        <div style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.58), rgba(0, 0, 0, 0.68)), url(${platformArchitectBgImg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.48,
          pointerEvents: "none",
          zIndex: -1
        }}></div>
        <p style={{
          color: "#e50914",
          fontWeight: "600",
          letterSpacing: "3px",
          fontSize: "0.75rem",
          marginBottom: "0.5rem"
        }}>
          PLATFORM ARCHITECTS
        </p>
        <h2 style={{
          fontSize: "1.6rem",
          fontWeight: "700",
          margin: "0 0 2.5rem 0",
          letterSpacing: "-0.5px"
        }}>
          Contact our team.
        </h2>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "3rem"
        }}>

          <div>
            <h4 style={{
              fontSize: "0.75rem",
              fontWeight: "700",
              letterSpacing: "2px",
              color: "#666",
              textTransform: "uppercase",
              marginBottom: "1.2rem"
            }}>Core Engineers</h4>

            {[
              { initials: "GK", name: "Gulmehakpreet Kaur", role: "Data Journalist & UI", desc: "Translates conflict and disaster data into reader-friendly interfaces." },
              { initials: "AA", name: "Arindam Arya", role: "Frontend Lead Architect", desc: "Designs responsive components & live crisis dashboards." },
              { initials: "BA", name: "Bhavin Ahuja", role: "Fullstack Platform Engineer", desc: "Handles API architecture & secure donation pipelines." }
            ].map((m, i) => (
              <div key={i} style={{
                display: "flex",
                alignItems: "center",
                gap: "1rem",
                padding: "1rem 0",
                borderBottom: "1px solid rgba(255,255,255,0.04)"
              }}>
                <div style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  background: "rgba(229,9,20,0.1)",
                  border: "1px solid rgba(229,9,20,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.85rem",
                  color: "#e50914",
                  fontWeight: "700",
                  flexShrink: 0
                }}>{m.initials}</div>
                <div>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: "700", margin: 0, color: "#fff" }}>{m.name}</h3>
                  <p style={{ color: "#e50914", fontWeight: "600", fontSize: "0.68rem", margin: "0.15rem 0", letterSpacing: "0.5px" }}>{m.role}</p>
                  <p style={{ color: "#777", fontSize: "0.78rem", margin: 0, lineHeight: "1.4" }}>{m.desc}</p>
                </div>
              </div>
            ))}

            <a href="mailto:kaurgulmehak23@gmail.com" style={{
              display: "inline-block",
              marginTop: "1.5rem",
              padding: "0.7rem 1.5rem",
              background: "transparent",
              border: "1px solid rgba(229,9,20,0.5)",
              color: "#fff",
              borderRadius: "999px",
              fontSize: "0.78rem",
              fontWeight: "600",
              textDecoration: "none",
              letterSpacing: "0.3px"
            }}>
              ✉ kaurgulmehak23@gmail.com
            </a>
          </div>

          <div>
            <h4 style={{
              fontSize: "0.75rem",
              fontWeight: "700",
              letterSpacing: "2px",
              color: "#e50914",
              textTransform: "uppercase",
              marginBottom: "1.2rem"
            }}>How to reach us</h4>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {platformLogs.map((m, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveLog(idx)}
                  onMouseEnter={() => setHoveredLog(idx)}
                  onMouseLeave={() => setHoveredLog(null)}
                  style={{
                    padding: "1rem 1.3rem",
                    borderRadius: hoveredLog === idx || activeLog === idx ? "999px" : "14px",
                    cursor: "pointer",
                    background: hoveredLog === idx || activeLog === idx
                      ? "rgba(229,9,20,0.06)"
                      : "transparent",
                    boxShadow: hoveredLog === idx || activeLog === idx
                      ? "0 6px 22px rgba(229,9,20,0.14)"
                      : "none",
                    transition: "all 0.35s ease",
                    transform: hoveredLog === idx ? "translateY(-2px)" : "none"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
                    <div style={{ flex: 1 }}>
                      <span style={{
                        fontSize: "0.65rem",
                        fontWeight: "700",
                        color: "#e50914",
                        letterSpacing: "1px"
                      }}>{m.version}</span>
                      <h5 style={{
                        fontSize: "0.9rem",
                        fontWeight: "700",
                        margin: "0.3rem 0 0.15rem 0",
                        color: "#e50914"
                      }}>{m.title}</h5>
                      <p style={{
                        color: "#888",
                        fontSize: "0.78rem",
                        margin: 0,
                        lineHeight: "1.5"
                      }}>{m.short}</p>
                    </div>
                    <span style={{
                      fontSize: "0.9rem",
                      color: activeLog === idx ? "#e50914" : "#555",
                      transition: "color 0.2s ease",
                      flexShrink: 0
                    }}>{activeLog === idx ? "−" : "+"}</span>
                  </div>
                  {activeLog === idx && (
                    <p style={{
                      marginTop: "0.8rem",
                      paddingTop: "0.8rem",
                      borderTop: "1px solid rgba(229,9,20,0.15)",
                      color: "#999",
                      fontSize: "0.75rem",
                      lineHeight: "1.55"
                    }}>{m.details}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section style={{
        position: "relative",
        zIndex: 1,
        padding: "4rem 6%",
        borderTop: "1px solid rgba(255,255,255,0.05)"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.5rem",
          maxWidth: "1100px"
        }}>
          <div>
            <p style={{
              color: "#e50914",
              fontWeight: "600",
              letterSpacing: "3px",
              fontSize: "0.7rem",
              marginBottom: "0.4rem"
            }}>DONATE · REPORT · RESPOND</p>
            <h2 style={{
              fontSize: "1.4rem",
              fontWeight: "700",
              margin: 0,
              lineHeight: "1.3",
              color: "#fff"
            }}>
              Help us turn headlines into<br />real-world relief.
            </h2>
          </div>
          <button
            onClick={() => navigate(user ? "/home" : "/")}
            style={{
              background: "#e50914",
              color: "#fff",
              border: "none",
              padding: "0.9rem 2rem",
              fontWeight: "700",
              cursor: "pointer",
              letterSpacing: "0.5px",
              borderRadius: "999px",
              fontSize: "0.85rem"
            }}
          >
            {user ? "Access Briefing Room →" : "Join Nowline →"}
          </button>
        </div>
      </section>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes heartbeat {
          0%, 100% { transform: scale(1); }
          25% { transform: scale(1.3); }
          50% { transform: scale(1); }
          75% { transform: scale(1.2); }
        }

        .crisis-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.5px;
          color: #e50914;
          background: rgba(229, 9, 20, 0.12);
          border: 1px solid #e50914;
          padding: 0.5rem 1.2rem;
          border-radius: 999px;
          text-decoration: none;
          cursor: pointer;
          transition: background 0.3s ease, color 0.3s ease,
                      transform 0.3s ease, box-shadow 0.3s ease;
        }
        .crisis-pill:hover,
        .crisis-pill:focus-visible {
          background: #e50914;
          color: #fff;
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(229, 9, 20, 0.45);
          outline: none;
        }
        .crisis-pill:active {
          transform: translateY(0) scale(0.97);
        }

        .pill-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: currentColor;
          animation: pulse 1.4s ease-in-out infinite;
        }
        .pill-heart {
          display: inline-block;
        }
        .crisis-pill-donate:hover .pill-heart,
        .crisis-pill-donate:focus-visible .pill-heart {
          animation: heartbeat 0.9s ease-in-out infinite;
        }
      `}</style>

      <SiteFooter />
    </div>
  );
}

