import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChefHat,
  LayoutDashboard,
  ScanLine,
  Archive,
  Sparkles,
  Bookmark,
  UtensilsCrossed,
  FlaskConical,
  RotateCcw,
  Menu,
  X,
  Leaf,
  ChevronRight,
} from "lucide-react";
import { Dashboard } from "./pages/Dashboard";
import { Pantry } from "./pages/Pantry";
import { Generator } from "./pages/Generator";
import { Scanner } from "./pages/Scanner";
import { Saved } from "./pages/Saved";
import { Details } from "./pages/Details";
import { useKitchen } from "./context/Kitchen";
import { useRoute } from "./hooks/useRoute";
const nav = [
  { path: "/", name: "Dashboard", Icon: LayoutDashboard },
  { path: "/scanner", name: "Fridge scanner", Icon: ScanLine },
  { path: "/pantry", name: "My pantry", Icon: Archive },
  { path: "/generate", name: "Recipe generator", Icon: Sparkles },
  { path: "/saved", name: "Saved recipes", Icon: Bookmark },
];
export default function App() {
  const route = useRoute(),
    { mode, reset } = useKitchen(),
    [open, menu] = useState(false),
    reduce = useReducedMotion();
  const section = nav.find(
    (n) =>
      n.path === route || (n.path !== "/" && route.startsWith(n.path + "/")),
  );
  const title =
    section?.name ||
    (route.startsWith("/recipe/") ? "Recipe details" : "Page unavailable");
  useEffect(() => {
    menu(false);
    document.title = title + " · PantryChef";
  }, [route, title]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);
  return (
    <div className="app">
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      {open && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => menu(false)}
        />
      )}
      <aside className={open ? "sidebar open" : "sidebar"}>
        <a className="brand" href="#/">
          <span className="brand-mark">
            <ChefHat />
          </span>
          Pantry<em>Chef</em>
        </a>
        <p className="tagline">Scan. Cook. Save. Zero Waste.</p>
        <button
          className="mobile close icon"
          aria-label="Close navigation"
          onClick={() => menu(false)}
        >
          <X />
        </button>
        <nav>
          <p className="nav-label">WORKSPACE</p>
          {nav.map(({ path, name, Icon }) => (
            <a
              key={path}
              className={section?.path === path ? "active" : ""}
              aria-current={section?.path === path ? "page" : undefined}
              href={"#" + path}
              onClick={() => menu(false)}
            >
              <Icon size={19} />
              {name}
            </a>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="mode-box">
            <strong>
              <FlaskConical size={17} />
              {mode === "Demo"
                ? "Demo Mode"
                : mode === "Gemini"
                  ? "Gemini connected"
                  : "Offline kitchen"}
            </strong>
            <p>
              {mode === "Demo"
                ? "Exploring with a sample pantry."
                : mode === "Gemini"
                  ? "AI tools are ready to use."
                  : "Start the API to use AI tools."}
            </p>
            {mode === "Demo" && (
              <button onClick={reset}>
                <RotateCcw size={13} />
                Reset demo
              </button>
            )}
          </div>
          <div className="local-profile">
            <span>
              <UtensilsCrossed size={18} />
            </span>
            <div>
              <b>My kitchen</b>
              <small>Local workspace</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <div className="topbar">
          <button
            className="mobile icon"
            aria-label="Open navigation"
            aria-expanded={open}
            onClick={() => menu(true)}
          >
            <Menu />
          </button>
          <span className="breadcrumb">
            <ChefHat size={16} />
            My kitchen
            <ChevronRight size={13} />
            <b>{title}</b>
          </span>
          <span className="mode-tag">
            <Leaf size={13} />
            {mode === "Demo" ? "Demo Mode" : mode}
          </span>
        </div>
        <main id="main" tabIndex={-1}>
          <motion.div
            key={route}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.17 }}
          >
            {route === "/" ? (
              <Dashboard />
            ) : route.startsWith("/pantry") ? (
              <Pantry soon={route === "/pantry/soon"} />
            ) : route === "/scanner" ? (
              <Scanner />
            ) : route === "/generate" ? (
              <Generator />
            ) : route === "/saved" ? (
              <Saved />
            ) : route.startsWith("/recipe/") ? (
              <Details id={route.slice(8)} />
            ) : (
              <div className="empty">
                <h2>Page unavailable</h2>
                <a href="#/">Return to dashboard</a>
              </div>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
