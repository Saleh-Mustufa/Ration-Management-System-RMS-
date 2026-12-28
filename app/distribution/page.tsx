"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Menu from "../menu";
import { errorMessage, getJson, postJson } from "@/lib/desk-api";
import { ITEMS, maskCnic } from "@/lib/ration-desk";
import type { Item } from "@/lib/ration-desk";
import type { SlipDetail } from "@/lib/slip";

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

function todayLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function describePackage(pkg: Record<Item, number>): string {
  return ITEMS.map((item) => `${LABEL[item]} ${pkg[item]} ${UNIT[item]}`).join(", ");
}

async function loadRations(date: string): Promise<SlipDetail[]> {
  const data = await getJson<{ rations: SlipDetail[] }>(`/api/distribution?date=${encodeURIComponent(date)}`);
  return data.rations;
}

export default function DistributionPage() {
  const [today, setToday] = useState("");
  const [cnic, setCnic] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [slip, setSlip] = useState<SlipDetail | null>(null);
  const [rations, setRations] = useState<SlipDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const date = todayLocal();
    setToday(date);

    let active = true;
    setLoading(true);
    setLoadError("");

    loadRations(date)
      .then((rows) => {
        if (active) setRations(rows);
      })
      .catch((reason) => {
        if (active) {
          setRations([]);
          setLoadError(errorMessage(reason));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleGive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    setSlip(null);

    try {
      const result = await postJson<{
        slip: string;
        package: Record<Item, number>;
        ration?: SlipDetail;
      }>("/api/distribution", { cnic, date: today });

      if (result.ration) {
        setSlip(result.ration);
        setMessage(`Slip ${result.ration.slip} given: ${describePackage(result.ration.items)}.`);
      } else {
        setMessage(`Slip ${result.slip}: ${describePackage(result.package)} given.`);
      }
      setCnic("");
      setReloadKey((value) => value + 1);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Menu current="/distribution" />
      <main id="main-content">
        <h1>Distribution</h1>
        <p className="lead">Give one ration to an eligible family. The date is always today.</p>

        <section className="panel">
          <h2>Give a ration</h2>
          <form onSubmit={handleGive}>
            <div className="fields">
              <p>
                <label htmlFor="cnic">Family CNIC</label>
                <br />
                <input
                  id="cnic"
                  placeholder="42101-1234567-1"
                  value={cnic}
                  onChange={(event) => setCnic(event.target.value)}
                  aria-describedby={error !== "" ? "ration-error" : undefined}
                  aria-invalid={error !== "" ? true : undefined}
                />
              </p>
              <p>
                <strong>Date:</strong>
                <br />
                {today === "" ? "…" : today}
              </p>
            </div>
            <p>
              <button type="submit" disabled={saving || today === ""}>
                {saving ? "Giving…" : "Give ration"}
              </button>
            </p>
          </form>

          {error !== "" ? (
            <p id="ration-error" role="alert">
              {error}
            </p>
          ) : null}
          {message !== "" ? <p role="status">{message}</p> : null}
        </section>

        {slip !== null ? (
          <section className="panel slip-card" aria-labelledby="slip-title">
            <div className="slip-head">
              <div>
                <p className="eyebrow">Ration slip</p>
                <h2 id="slip-title">Slip {slip.slip}</h2>
              </div>
              <span className="badge badge-eligible">{slip.packageSize} package</span>
            </div>

            <dl className="slip-details">
              <div>
                <dt>Family</dt>
                <dd>{slip.name}</dd>
              </div>
              <div>
                <dt>CNIC</dt>
                <dd>{maskCnic(slip.cnic)}</dd>
              </div>
              <div>
                <dt>Area</dt>
                <dd>{slip.area}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{slip.date}</dd>
              </div>
              <div>
                <dt>Package size</dt>
                <dd>{slip.packageSize}</dd>
              </div>
            </dl>

            <ul className="slip-items" aria-label="Items given">
              {ITEMS.map((item) => (
                <li key={item}>
                  <span>{LABEL[item]}</span>
                  <strong>
                    {slip.items[item]} {UNIT[item]}
                  </strong>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="panel">
          <h2>Today&apos;s rations</h2>
          {loading ? <p role="status">Loading today&apos;s rations…</p> : null}
          {loadError !== "" ? (
            <>
              <p role="alert">{loadError}</p>
              <button type="button" onClick={() => setReloadKey((value) => value + 1)}>
                Try again
              </button>
            </>
          ) : null}
          {!loading && loadError === "" && rations.length === 0 ? <p>No rations given today.</p> : null}
          {!loading && rations.length > 0 ? (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Today&apos;s rations</caption>
                <thead>
                  <tr>
                    <th scope="col">Slip</th>
                    <th scope="col">Family</th>
                    <th scope="col">CNIC</th>
                    <th scope="col">Area</th>
                    <th scope="col">Date</th>
                    <th scope="col">Package</th>
                    <th scope="col">Items</th>
                  </tr>
                </thead>
                <tbody>
                  {rations.map((entry) => (
                    <tr key={entry.slip}>
                      <td>{entry.slip}</td>
                      <td>{entry.name}</td>
                      <td>{maskCnic(entry.cnic)}</td>
                      <td>{entry.area}</td>
                      <td>{entry.date}</td>
                      <td>{entry.packageSize}</td>
                      <td>{describePackage(entry.items)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </main>
    </>
  );
}
