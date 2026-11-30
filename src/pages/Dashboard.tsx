import {
  Archive,
  AlarmClock,
  Bookmark,
  ScanLine,
  Sparkles,
  CalendarDays,
  Leaf,
  ChefHat,
} from "lucide-react";
import { useKitchen } from "../context/Kitchen";
import { matched } from "../data/recipes";
import { localDate, daysLeft, expiryText } from "../utils/dates";
import { RecipeCard } from "../components/RecipeCard";
export function Dashboard() {
  const { state } = useKitchen();
  const soon = state.pantry
    .filter((i) => daysLeft(i.expiry) >= 0 && daysLeft(i.expiry) <= 3)
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
  const recipes = matched({
    pantry: state.pantry,
    extra: [],
    today: localDate(),
    cuisine: "Any cuisine",
    diet: "Any diet",
    otherDiet: "",
    minutes: 240,
    servings: 2,
    difficulty: "Any difficulty",
  });

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            <span /> KITCHEN DASHBOARD
          </p>
          <h1>Kitchen overview</h1>
        </div>
        <span className="date">
          <CalendarDays size={16} />
          {new Intl.DateTimeFormat("en", {
            weekday: "short",
            month: "short",
            day: "numeric",
          }).format(new Date())}
        </span>
      </header>
      <section className="hero">
        <div className="hero-content">
          <span className="hero-kicker">
            <Leaf size={15} /> WELCOME TO YOUR KITCHEN
          </span>
          <h2>
            What’s cooking
            <br />
            <em>today?</em>
          </h2>
          <p>Turn the ingredients you have into a meal you love.</p>
          <div className="actions">
            <a className="btn amber" href="#/scanner">
              <ScanLine size={17} />
              Scan ingredients
            </a>
            <a className="btn glass" href="#/generate">
              <Sparkles size={16} />
              Find a recipe
            </a>
          </div>
        </div>
      </section>
      <div className="stats">
        {[
          {
            label: "Pantry ingredients",
            value: state.pantry.length,
            I: Archive,
            cls: "sage",
            url: "/pantry",
          },
          {
            label: "Expiring soon",
            value: soon.length,
            I: AlarmClock,
            cls: "peach",
            url: "/pantry/soon",
          },
          {
            label: "Saved recipes",
            value: state.saved.length,
            I: Bookmark,
            cls: "lilac",
            url: "/saved",
          },
        ].map(({ label, value, I, cls, url }) => (
          <a className="stat" key={label} href={"#" + url}>
            <span className={"stat-icon " + cls}>
              <I />
            </span>
            <div>
              <b>{value}</b>
              <span>{label}</span>
            </div>
          </a>
        ))}
      </div>
      <section className="block">
        <div className="section-head">
          <div>
            <p className="eyebrow">
              <span /> FROM YOUR PANTRY
            </p>
            <h2>Recipe picks</h2>
          </div>
          <a className="text-link" href="#/generate">
            <Sparkles size={15} /> Recipe generator
          </a>
        </div>
        {recipes.length ? (
          <div className="cards">
            {recipes.map((r) => (
              <RecipeCard r={r} key={r.id} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <ChefHat />
            Add pantry ingredients to see matching recipes.
          </div>
        )}
      </section>
      <section className="block">
        <div className="section-head">
          <div>
            <p className="eyebrow">
              <span /> WASTE LESS
            </p>
            <h2>Use it soon</h2>
          </div>
          <a className="text-link" href="#/pantry/soon">
            View pantry
          </a>
        </div>
        <div className="soon-list">
          {soon.length ? (
            soon.map((i) => (
              <div key={i.id}>
                <strong>{i.name}</strong>
                <span>
                  {i.quantity} {i.unit}
                </span>
                <small className="pill warm">{expiryText(i.expiry)}</small>
              </div>
            ))
          ) : (
            <p>No ingredients due in the next three days.</p>
          )}
        </div>
      </section>
    </>
  );
}
