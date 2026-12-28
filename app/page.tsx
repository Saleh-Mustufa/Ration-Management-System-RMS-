"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Menu from "./menu";
import { errorMessage, getJson } from "@/lib/desk-api";
import type { HomeSummary, Item } from "@/lib/ration-desk";

const LABEL: Record<Item, string> = {
  flour: "Flour",
  rice: "Rice",
  sugar: "Sugar",
  oil: "Oil",
  daal: "Daal",
};

function todayLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function describeLow(items: Item[]): string {
  if (items.length === 0) return "No item is running low";
  return `Running low: ${items.map((item) => LABEL[item]).join(", ")}`;
}

async function loadSummary(): Promise<HomeSummary> {
  const data = await getJson<{ summary: HomeSummary }>(`/api/home?today=${todayLocal()}`);
  return data.summary;
}

function FamiliesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20" />
      <circle cx="10" cy="8" r="3" />
      <path d="M20 20v-1.5a3.4 3.4 0 0 0-2.5-3.3" />
      <path d="M15.5 5.2a3 3 0 0 1 0 5.6" />
    </svg>
  );
}

function StockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 8.5 12 4 4 8.5v7L12 20l8-3.5v-8Z" />
      <path d="M4 8.5 12 13l8-4.5" />
      <path d="M12 13v7" />
    </svg>
  );
}

function DistributionIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M9 8h6" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </svg>
  );
}

function ReportIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-7" />
      <path d="M22 20H2" />
    </svg>
  );
}

export default function Home() {
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    loadSummary()
      .then((next) => {
        if (active) setSummary(next);
      })
      .catch((reason) => {
        if (active) {
          setSummary(null);
          setError(errorMessage(reason));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <>
      <Menu current="/" />
      <main id="main-content">
        <header className="page-head">
          <span className="eyebrow">Welfare desk · Karachi</span>
          <h1>Ration Desk</h1>
          <p className="lead">Today at the welfare desk.</p>
        </header>

        {loading ? <p role="status">Loading the desk…</p> : null}
        {error !== "" ? (
          <section className="panel">
            <p role="alert">{error}</p>
            <button type="button" onClick={() => setReloadKey((value) => value + 1)}>
              Try again
            </button>
          </section>
        ) : null}

        <div className="cards">
          <Link className="card" href="/families">
            <span className="card-icon" aria-hidden="true">
              <FamiliesIcon />
            </span>
            <h2>Families</h2>
            <span className="stat">{summary ? summary.familiesRegistered : "…"}</span>
            <p>Families registered</p>
          </Link>
          <Link className="card" href="/stock">
            <span className="card-icon" aria-hidden="true">
              <StockIcon />
            </span>
            <h2>Stock</h2>
            <span className="stat">{summary ? summary.lowStockItems.length : "…"}</span>
            <p>{summary ? describeLow(summary.lowStockItems) : "Items running low"}</p>
          </Link>
          <Link className="card" href="/distribution">
            <span className="card-icon" aria-hidden="true">
              <DistributionIcon />
            </span>
            <h2>Distribution</h2>
            <span className="stat">{summary ? summary.rationsToday : "…"}</span>
            <p>Rations given today</p>
          </Link>
          <Link className="card" href="/report">
            <span className="card-icon" aria-hidden="true">
              <ReportIcon />
            </span>
            <h2>Report</h2>
            <p>Monthly numbers, families not served and the CSV download.</p>
          </Link>
        </div>
      </main>
    </>
  );
}
