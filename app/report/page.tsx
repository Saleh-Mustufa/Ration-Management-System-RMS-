"use client";

import { useEffect, useState } from "react";
import Menu from "../menu";
import { errorMessage, getJson } from "@/lib/desk-api";
import { AREAS, ITEMS } from "@/lib/ration-desk";
import type { Area, Item } from "@/lib/ration-desk";

const LABEL: Record<Item, string> = {
  flour: "Flour",
  rice: "Rice",
  sugar: "Sugar",
  oil: "Oil",
  daal: "Daal",
};

const UNIT: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

type ReportView = {
  familiesServed: number;
  byArea: Record<Area, number>;
  stockUsed: Record<Item, number>;
  notServed: { name: string; cnic: string }[];
};

function thisMonthLocal(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

async function loadReport(month: string): Promise<ReportView> {
  const data = await getJson<{ report: ReportView }>(`/api/report?month=${encodeURIComponent(month)}`);
  return data.report;
}

export default function ReportPage() {
  const [month, setMonth] = useState("");
  const [report, setReport] = useState<ReportView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setMonth(thisMonthLocal());
  }, []);

  useEffect(() => {
    if (month === "") return;

    let active = true;
    setLoading(true);
    setError("");

    loadReport(month)
      .then((next) => {
        if (active) setReport(next);
      })
      .catch((reason) => {
        if (active) {
          setReport(null);
          setError(errorMessage(reason));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month, reloadKey]);

  async function handleDownload() {
    if (month === "") return;

    setDownloading(true);
    setDownloadError("");

    try {
      const response = await fetch(`/api/report/csv?month=${encodeURIComponent(month)}`, { cache: "no-store" });
      if (!response.ok) {
        let message = "Could not download the report.";
        try {
          const body = (await response.json()) as { error?: string };
          if (body.error) message = body.error;
        } catch {
          // Keep the clear default message.
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `report-${month}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setDownloadError(errorMessage(reason));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <Menu current="/report" />
      <main id="main-content">
        <h1>Monthly report</h1>
        <p className="lead">Pick a month to see who was helped and what was used.</p>

        <section className="panel">
          <p>
            <label htmlFor="month">Month</label>
            <br />
            <input
              id="month"
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              aria-describedby={error !== "" ? "report-error" : undefined}
              aria-invalid={error !== "" ? true : undefined}
            />
          </p>
          <button type="button" onClick={handleDownload} disabled={downloading || month === "" || report === null}>
            {downloading ? "Downloading…" : "Download CSV"}
          </button>
          {downloadError !== "" ? (
            <p id="download-error" role="alert">
              {downloadError}
            </p>
          ) : null}
        </section>

        {loading ? <p role="status">Loading the report…</p> : null}
        {error !== "" ? (
          <section className="panel">
            <p id="report-error" role="alert">
              {error}
            </p>
            <button type="button" onClick={() => setReloadKey((value) => value + 1)}>
              Try again
            </button>
          </section>
        ) : null}
        {!loading && error === "" && report === null ? <p>Pick a month to see the report.</p> : null}

        {report !== null ? (
          <>
            <section className="stat-grid" aria-label="Report summary">
              <div className="stat-card">
                <p className="label">Families served</p>
                <p className="stat">{report.familiesServed}</p>
              </div>
              <div className="stat-card">
                <p className="label">Eligible not served</p>
                <p className="stat">{report.notServed.length}</p>
              </div>
              <div className="stat-card">
                <p className="label">Areas reached</p>
                <p className="stat">
                  {AREAS.filter((area) => report.byArea[area] > 0).length}{" "}
                  <span className="stat-of">of {AREAS.length}</span>
                </p>
              </div>
            </section>

            <section className="panel">
              <h2>Families by area</h2>
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">Families by area</caption>
                  <thead>
                    <tr>
                      <th scope="col">Area</th>
                      <th scope="col">Families</th>
                    </tr>
                  </thead>
                  <tbody>
                    {AREAS.map((area) => (
                      <tr key={area}>
                        <td>{area}</td>
                        <td>{report.byArea[area]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel">
              <h2>Items used</h2>
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">Items used</caption>
                  <thead>
                    <tr>
                      <th scope="col">Item</th>
                      <th scope="col">Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ITEMS.map((item) => (
                      <tr key={item}>
                        <td>{LABEL[item]}</td>
                        <td>
                          {report.stockUsed[item]} {UNIT[item]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel">
              <h2>Eligible families not served</h2>
              {report.notServed.length === 0 ? (
                <div className="callout callout-ok">Every eligible family was served.</div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <caption className="sr-only">Eligible families not served</caption>
                    <thead>
                      <tr>
                        <th scope="col">Head of family</th>
                        <th scope="col">CNIC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.notServed.map((entry, index) => (
                        <tr key={`${entry.cnic}-${index}`}>
                          <td>{entry.name}</td>
                          <td>{entry.cnic}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>
    </>
  );
}
