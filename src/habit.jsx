import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Check, X, Plus, Trash2, Pencil, ListChecks, CalendarDays, SlidersHorizontal, Sparkles } from "lucide-react";

/* ---------------------------------------------------------
   Design tokens
   bg: soft sage paper · ink: deep forest-black
   accent-done: forest green · accent-notdone: muted clay
--------------------------------------------------------- */
const T = {
  bg: "#F4F7F0",
  surface: "#FFFFFF",
  border: "#DEE4D8",
  ink: "#1F2A22",
  inkMuted: "#66756A",
  inkFaint: "#98A398",
  done: "#2F6B4F",
  doneSoft: "#E4EFE7",
  notdone: "#8C5A46",
  notdoneSoft: "#F3E9E4",
  gold: "#C89B3C",
};

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Manrope:wght@400;500;600;700;800&display=swap');
`;

const SUGGESTIONS = ["Drink water", "Exercise", "Read", "Meditate", "Take vitamins", "Sleep 8 hours", "No sugar", "Journal"];

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayKey() {
  return dateKey(new Date());
}

function keyToDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function displayDate(key, opts = {}) {
  const d = keyToDate(key);
  const isToday = key === todayKey();
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const isYesterday = key === dateKey(yest);
  const month = d.toLocaleDateString(undefined, { month: "long" });
  const dayNum = d.getDate();
  if (opts.short) {
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  const base = `${month} ${dayNum}`;
  if (isToday) return `Today — ${base}`;
  if (isYesterday) return `Yesterday — ${base}`;
  return `${d.toLocaleDateString(undefined, { weekday: "long" })} — ${base}`;
}

function shortWeekday(key) {
  return keyToDate(key).toLocaleDateString(undefined, { weekday: "short" });
}

function lastNDates(n, endKey = todayKey()) {
  const end = keyToDate(endKey);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    out.push(dateKey(d));
  }
  return out;
}

function getHabitStreak(records, habitId, endKey = todayKey()) {
  let cursor = keyToDate(endKey);
  let streak = 0;

  while (true) {
    const key = dateKey(cursor);
    const value = records[key]?.[habitId] ?? null;

    if (value === true) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }

    break;
  }

  return streak;
}

/* ---------------------------------------------------------
   Storage
--------------------------------------------------------- */
async function loadStorage() {
  let habits = [];
  let records = {};
  try {
    const storedHabits = window.localStorage.getItem("habits");
    if (storedHabits) habits = JSON.parse(storedHabits);
  } catch (e) {}
  try {
    const storedRecords = window.localStorage.getItem("records");
    if (storedRecords) records = JSON.parse(storedRecords);
  } catch (e) {}
  return { habits, records };
}

async function persistHabits(habits) {
  try {
    window.localStorage.setItem("habits", JSON.stringify(habits));
  } catch (e) {}
}

async function persistRecords(records) {
  try {
    window.localStorage.setItem("records", JSON.stringify(records));
  } catch (e) {}
}

/* ---------------------------------------------------------
   Today Ring — signature element
   A donut divided into one arc per habit, colored by status.
--------------------------------------------------------- */
function TodayRing({ habits, todayStatus }) {
  const size = 176;
  const r = 72;
  const cx = size / 2;
  const cy = size / 2;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * r;
  const n = Math.max(habits.length, 1);
  const gapPx = habits.length > 1 ? 5 : 0;

  const doneCount = habits.filter((h) => todayStatus[h.id] === true).length;

  let acc = 0;
  const arcs = habits.map((h) => {
    const frac = 1 / n;
    const segLen = Math.max(frac * circumference - gapPx, 0);
    const dashOffset = circumference - acc * circumference - gapPx / 2;
    acc += frac;
    const status = todayStatus[h.id];
    const color = status === true ? T.done : status === false ? T.notdone : T.border;
    return { segLen, dashOffset, color, key: h.id };
  });

  return (
    <div style={{ position: "relative", width: size, height: size, margin: "0 auto" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`rotate(-90 ${cx} ${cy})`}>
          {arcs.length === 0 ? (
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={T.border} strokeWidth={strokeWidth} />
          ) : (
            arcs.map((a) => (
              <circle
                key={a.key}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={a.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${a.segLen} ${circumference}`}
                strokeDashoffset={a.dashOffset}
                style={{ transition: "stroke 0.2s ease" }}
              />
            ))
          )}
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ fontFamily: "Fraunces, serif", fontSize: 34, fontWeight: 600, color: T.ink, lineHeight: 1 }}>
          {doneCount}
          <span style={{ color: T.inkFaint, fontSize: 22 }}>/{habits.length}</span>
        </div>
        <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 11, letterSpacing: 1, color: T.inkMuted, marginTop: 4, textTransform: "uppercase" }}>
          done today
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   Segmented Done / Not done control
--------------------------------------------------------- */
function StatusControl({ value, onChange }) {
  const btnBase = {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "12px 10px",
    fontFamily: "Manrope, sans-serif",
    fontSize: 14,
    fontWeight: 700,
    border: "none",
    cursor: "pointer",
    transition: "background 0.15s ease, color 0.15s ease",
  };
  return (
    <div style={{ display: "flex", borderRadius: 12, overflow: "hidden", border: `1.5px solid ${T.border}` }}>
      <button
        aria-pressed={value === true}
        style={{
          ...btnBase,
          background: value === true ? T.done : T.surface,
          color: value === true ? "#fff" : T.inkMuted,
        }}
        onClick={() => onChange(value === true ? null : true)}
      >
        <Check size={16} strokeWidth={3} /> Done
      </button>
      <div style={{ width: 1.5, background: T.border }} />
      <button
        aria-pressed={value === false}
        style={{
          ...btnBase,
          background: value === false ? T.notdone : T.surface,
          color: value === false ? "#fff" : T.inkMuted,
        }}
        onClick={() => onChange(value === false ? null : false)}
      >
        <X size={16} strokeWidth={3} /> Not done
      </button>
    </div>
  );
}

/* ---------------------------------------------------------
   Onboarding
--------------------------------------------------------- */
function Onboarding({ onFinish, onRestore }) {
  const [draft, setDraft] = useState([]);
  const [text, setText] = useState("");

  const add = (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (draft.some((d) => d.name.toLowerCase() === trimmed.toLowerCase())) return;
    setDraft((d) => [...d, { id: uid(), name: trimmed }]);
    setText("");
  };

  const restoreBackup = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const raw = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read backup file"));
        reader.readAsText(file);
      });

      const parsed = JSON.parse(raw);
      const nextHabits = Array.isArray(parsed.habits) ? parsed.habits : [];
      const nextRecords = parsed.records && typeof parsed.records === "object" ? parsed.records : {};
      if (nextHabits.length === 0 && Object.keys(nextRecords).length === 0) {
        throw new Error("empty backup");
      }
      onRestore(nextHabits, nextRecords);
    } catch (e) {
      alert("That backup file is not valid.");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div style={{ minHeight: "100%", display: "flex", flexDirection: "column", padding: "36px 22px 22px" }}>
      <div style={{ marginBottom: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.gold, marginBottom: 10 }}>
          <Sparkles size={18} />
          <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
            Set up
          </span>
        </div>
        <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 30, fontWeight: 600, color: T.ink, margin: 0, lineHeight: 1.15 }}>
          What do you want{"\n"}to keep up with?
        </h1>
        <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 14, color: T.inkMuted, marginTop: 10, lineHeight: 1.5 }}>
          Add a few habits to track daily. You can add or remove more anytime.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(text);
        }}
        style={{ display: "flex", gap: 8, marginBottom: 14 }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Drink water"
          style={{
            flex: 1,
            padding: "13px 14px",
            borderRadius: 12,
            border: `1.5px solid ${T.border}`,
            fontFamily: "Manrope, sans-serif",
            fontSize: 15,
            color: T.ink,
            outline: "none",
            background: T.surface,
          }}
        />
        <button
          type="submit"
          style={{
            width: 48,
            borderRadius: 12,
            border: "none",
            background: T.ink,
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <Plus size={20} />
        </button>
      </form>

      {draft.length === 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 700, color: T.inkFaint, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.8 }}>
            Quick add
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => add(s)}
                style={{
                  padding: "9px 14px",
                  borderRadius: 999,
                  border: `1.5px solid ${T.border}`,
                  background: T.surface,
                  color: T.ink,
                  fontFamily: "Manrope, sans-serif",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: "auto" }}>
        {draft.map((h) => (
          <div
            key={h.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "13px 14px",
              background: T.surface,
              border: `1.5px solid ${T.border}`,
              borderRadius: 12,
              marginBottom: 8,
            }}
          >
            <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 15, fontWeight: 600, color: T.ink }}>{h.name}</span>
            <button
              onClick={() => setDraft((d) => d.filter((x) => x.id !== h.id))}
              style={{ border: "none", background: "transparent", color: T.inkFaint, cursor: "pointer", padding: 4 }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <button
          disabled={draft.length === 0}
          onClick={() => onFinish(draft)}
          style={{
            flex: 1,
            padding: "16px",
            borderRadius: 14,
            border: "none",
            background: draft.length === 0 ? T.border : T.ink,
            color: draft.length === 0 ? T.inkFaint : "#fff",
            fontFamily: "Manrope, sans-serif",
            fontSize: 16,
            fontWeight: 800,
            cursor: draft.length === 0 ? "default" : "pointer",
          }}
        >
          Start tracking{draft.length > 0 ? ` (${draft.length})` : ""}
        </button>
      </div>

      <div style={{ marginTop: 14 }}>
        <label
          htmlFor="onboarding-restore-backup"
          style={{
            display: "block",
            width: "100%",
            textAlign: "center",
            border: `1.5px solid ${T.border}`,
            borderRadius: 12,
            padding: "12px 14px",
            background: T.surface,
            color: T.ink,
            fontFamily: "Manrope, sans-serif",
            fontSize: 14,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Restore backup
        </label>
        <input
          id="onboarding-restore-backup"
          aria-label="Restore backup"
          type="file"
          accept=".json,application/json"
          onChange={restoreBackup}
          style={{ display: "none" }}
        />
      </div>
    </div>
  );
}

function SummaryCard({ habits, records }) {
  const tKey = todayKey();
  const todayStatus = records[tKey] || {};
  const doneCount = habits.filter((h) => todayStatus[h.id] === true).length;
  const streak = habits.length ? Math.max(0, ...habits.map((h) => getHabitStreak(records, h.id))) : 0;

  return (
    <div
      style={{
        background: T.doneSoft,
        border: `1.5px solid ${T.border}`,
        borderRadius: 16,
        padding: "16px 16px 14px",
        marginBottom: 22,
      }}
    >
      <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 11, fontWeight: 800, letterSpacing: 1.2, color: T.done, textTransform: "uppercase" }}>
        Summary
      </div>
      <div style={{ marginTop: 8, fontFamily: "Manrope, sans-serif", fontSize: 18, fontWeight: 800, color: T.ink }}>
        {doneCount} of {habits.length} habits done
      </div>
      <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div
          style={{
            display: "inline-flex",
            background: T.surface,
            borderRadius: 999,
            padding: "7px 10px",
            border: `1.5px solid ${T.border}`,
            fontFamily: "Manrope, sans-serif",
            fontSize: 12,
            fontWeight: 800,
            color: T.ink,
          }}
        >
          <span style={{ color: T.inkMuted, marginRight: 6 }}>Current streak</span>
          {streak} day{streak === 1 ? "" : "s"}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   Today screen
--------------------------------------------------------- */
function TodayScreen({ habits, records, setStatus }) {
  const tKey = todayKey();
  const todayStatus = records[tKey] || {};

  return (
    <div style={{ padding: "28px 20px 100px" }}>
      <div style={{ marginBottom: 4, fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: T.gold, textTransform: "uppercase" }}>
        Today
      </div>
      <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 26, fontWeight: 600, color: T.ink, margin: "0 0 22px" }}>
        {displayDate(tKey)}
      </h1>

      <SummaryCard habits={habits} records={records} />
      <TodayRing habits={habits} todayStatus={todayStatus} />

      <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 10 }}>
        {habits.map((h) => (
          <div
            key={h.id}
            style={{
              background: T.surface,
              border: `1.5px solid ${T.border}`,
              borderRadius: 14,
              padding: 14,
            }}
          >
            <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 16, fontWeight: 700, color: T.ink, marginBottom: 10 }}>
              {h.name}
            </div>
            <StatusControl value={todayStatus[h.id] ?? null} onChange={(v) => setStatus(tKey, h.id, v)} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   History screen — dot matrix grid
--------------------------------------------------------- */
function Dot({ status }) {
  if (status === true) {
    return (
      <div style={{ width: 26, height: 26, borderRadius: "50%", background: T.done, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
        <Check size={14} strokeWidth={3} color="#fff" />
      </div>
    );
  }
  if (status === false) {
    return (
      <div style={{ width: 26, height: 26, borderRadius: "50%", background: T.notdone, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
        <X size={14} strokeWidth={3} color="#fff" />
      </div>
    );
  }
  return (
    <div style={{ width: 26, height: 26, borderRadius: "50%", border: `1.5px dashed ${T.border}`, margin: "0 auto" }} />
  );
}

function HistoryScreen({ habits, records }) {
  const [range, setRange] = useState(7);
  const dates = useMemo(() => lastNDates(range), [range]);

  return (
    <div style={{ padding: "28px 20px 100px" }}>
      <div style={{ marginBottom: 4, fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: T.gold, textTransform: "uppercase" }}>
        History
      </div>
      <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 26, fontWeight: 600, color: T.ink, margin: "0 0 16px" }}>
        Your consistency
      </h1>

      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {[7, 14, 30].map((n) => (
          <button
            key={n}
            onClick={() => setRange(n)}
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              border: `1.5px solid ${range === n ? T.ink : T.border}`,
              background: range === n ? T.ink : T.surface,
              color: range === n ? "#fff" : T.inkMuted,
              fontFamily: "Manrope, sans-serif",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {n} days
          </button>
        ))}
      </div>

      {habits.length === 0 ? (
        <EmptyState text="No habits yet. Add some from Manage." />
      ) : (
        <div style={{ background: T.surface, border: `1.5px solid ${T.border}`, borderRadius: 16, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 100 + dates.length * 44 }}>
              <thead>
                <tr>
                  <th
                    style={{
                      position: "sticky",
                      left: 0,
                      background: T.surface,
                      textAlign: "left",
                      padding: "12px 14px",
                      fontFamily: "Manrope, sans-serif",
                      fontSize: 12,
                      fontWeight: 800,
                      color: T.inkFaint,
                      textTransform: "uppercase",
                      letterSpacing: 0.6,
                      borderBottom: `1.5px solid ${T.border}`,
                      minWidth: 128,
                    }}
                  >
                    Habit
                  </th>
                  {dates.map((d) => (
                    <th
                      key={d}
                      style={{
                        padding: "10px 4px",
                        fontFamily: "Manrope, sans-serif",
                        fontSize: 11,
                        fontWeight: 700,
                        color: d === todayKey() ? T.gold : T.inkFaint,
                        borderBottom: `1.5px solid ${T.border}`,
                        width: 44,
                      }}
                    >
                      <div>{shortWeekday(d)}</div>
                      <div style={{ fontSize: 11, marginTop: 1 }}>{keyToDate(d).getDate()}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {habits.map((h, idx) => (
                  <tr key={h.id}>
                    <td
                      style={{
                        position: "sticky",
                        left: 0,
                        background: T.surface,
                        padding: "12px 14px",
                        fontFamily: "Manrope, sans-serif",
                        fontSize: 14,
                        fontWeight: 600,
                        color: T.ink,
                        borderBottom: idx === habits.length - 1 ? "none" : `1px solid ${T.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h.name}
                    </td>
                    {dates.map((d) => (
                      <td
                        key={d}
                        style={{
                          padding: "8px 4px",
                          borderBottom: idx === habits.length - 1 ? "none" : `1px solid ${T.border}`,
                        }}
                      >
                        <Dot status={(records[d] || {})[h.id] ?? null} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 16, marginTop: 16, fontFamily: "Manrope, sans-serif", fontSize: 12, color: T.inkMuted }}>
        <Legend color={T.done} label="Done" />
        <Legend color={T.notdone} label="Not done" />
        <Legend color={T.border} label="No record" dashed />
      </div>
    </div>
  );
}

function Legend({ color, label, dashed }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ width: 12, height: 12, borderRadius: "50%", background: dashed ? "transparent" : color, border: dashed ? `1.5px dashed ${color}` : "none" }} />
      {label}
    </div>
  );
}

/* ---------------------------------------------------------
   Manage screen
--------------------------------------------------------- */
function ManageScreen({ habits, addHabit, renameHabit, deleteHabit, records, restoreData }) {
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [armedDelete, setArmedDelete] = useState(null);
  const [reminderEnabled, setReminderEnabled] = useState(() => {
    try {
      const raw = window.localStorage.getItem("habit-reminder");
      return raw ? JSON.parse(raw).enabled === true : false;
    } catch (e) {
      return false;
    }
  });
  const [reminderTime, setReminderTime] = useState(() => {
    try {
      const raw = window.localStorage.getItem("habit-reminder");
      return raw ? JSON.parse(raw).time || "21:00" : "21:00";
    } catch (e) {
      return "21:00";
    }
  });

  const submitAdd = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    addHabit(trimmed);
    setText("");
  };

  const startEdit = (h) => {
    setEditingId(h.id);
    setEditText(h.name);
  };

  const commitEdit = () => {
    const trimmed = editText.trim();
    if (trimmed) renameHabit(editingId, trimmed);
    setEditingId(null);
  };

  const exportBackup = () => {
    const payload = { habits, records };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "habit-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
    alert("Backup exported.");
  };

  const restoreBackup = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const raw = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read backup file"));
        reader.readAsText(file);
      });

      const parsed = JSON.parse(raw);
      const nextHabits = Array.isArray(parsed.habits) ? parsed.habits : [];
      const nextRecords = parsed.records && typeof parsed.records === "object" ? parsed.records : {};
      restoreData(nextHabits, nextRecords);
      alert("Backup restored.");
    } catch (e) {
      alert("That backup file is not valid.");
    } finally {
      event.target.value = "";
    }
  };

  const toggleReminder = () => {
    const nextEnabled = !reminderEnabled;
    setReminderEnabled(nextEnabled);
    const payload = { enabled: nextEnabled, time: reminderTime };
    window.localStorage.setItem("habit-reminder", JSON.stringify(payload));
  };

  const updateReminderTime = (event) => {
    const nextTime = event.target.value;
    setReminderTime(nextTime);
    const payload = { enabled: reminderEnabled, time: nextTime };
    window.localStorage.setItem("habit-reminder", JSON.stringify(payload));
  };

  return (
    <div style={{ padding: "28px 20px 100px" }}>
      <div style={{ marginBottom: 4, fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: T.gold, textTransform: "uppercase" }}>
        Manage
      </div>
      <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 26, fontWeight: 600, color: T.ink, margin: "0 0 20px" }}>
        Your habits
      </h1>

      <form onSubmit={submitAdd} style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a new habit"
          style={{
            flex: 1,
            padding: "13px 14px",
            borderRadius: 12,
            border: `1.5px solid ${T.border}`,
            fontFamily: "Manrope, sans-serif",
            fontSize: 15,
            color: T.ink,
            outline: "none",
            background: T.surface,
          }}
        />
        <button
          type="submit"
          style={{
            width: 48,
            borderRadius: 12,
            border: "none",
            background: T.ink,
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <Plus size={20} />
        </button>
      </form>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 800, color: T.inkFaint, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.8 }}>
          Quick add
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {SUGGESTIONS.slice(0, 6).map((s) => (
            <button
              key={s}
              onClick={() => addHabit(s)}
              style={{
                padding: "8px 12px",
                borderRadius: 999,
                border: `1.5px solid ${T.border}`,
                background: T.surface,
                color: T.ink,
                fontFamily: "Manrope, sans-serif",
                fontSize: 12.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        <button
          type="button"
          onClick={exportBackup}
          style={{
            flex: 1,
            border: `1.5px solid ${T.border}`,
            borderRadius: 12,
            padding: "11px 14px",
            background: T.surface,
            color: T.ink,
            fontFamily: "Manrope, sans-serif",
            fontSize: 14,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Export backup
        </button>

        <label
          htmlFor="restore-backup-input"
          style={{
            flex: 1,
            border: `1.5px solid ${T.border}`,
            borderRadius: 12,
            padding: "11px 14px",
            background: T.surface,
            color: T.ink,
            fontFamily: "Manrope, sans-serif",
            fontSize: 14,
            fontWeight: 800,
            cursor: "pointer",
            textAlign: "center",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          Restore backup
        </label>
        <input
          id="restore-backup-input"
          aria-label="Restore backup"
          type="file"
          accept=".json,application/json"
          onChange={restoreBackup}
          style={{ display: "none" }}
        />
      </div>

      <div
        style={{
          background: T.surface,
          border: `1.5px solid ${T.border}`,
          borderRadius: 14,
          padding: 14,
          marginBottom: 18,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 11, fontWeight: 800, letterSpacing: 1.1, color: T.inkFaint, textTransform: "uppercase" }}>
              Reminder
            </div>
            <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 15, fontWeight: 700, color: T.ink, marginTop: 4 }}>
              Daily check-in
            </div>
          </div>
          <button
            type="button"
            aria-label="Enable reminder"
            onClick={toggleReminder}
            style={{
              width: 52,
              height: 30,
              borderRadius: 999,
              border: "none",
              background: reminderEnabled ? T.done : T.border,
              position: "relative",
              cursor: "pointer",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: reminderEnabled ? 26 : 4,
                top: 4,
                width: 22,
                height: 22,
                borderRadius: "50%",
                background: "#fff",
                transition: "left 0.2s ease",
                boxShadow: "0 1px 4px rgba(0,0,0,0.12)",
              }}
            />
          </button>
        </div>

        {reminderEnabled && (
          <div style={{ marginTop: 12 }}>
            <label style={{ display: "block", marginBottom: 6, fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 700, color: T.inkMuted }} htmlFor="reminder-time">
              Reminder time
            </label>
            <input
              id="reminder-time"
              type="time"
              value={reminderTime}
              onChange={updateReminderTime}
              style={{
                width: "100%",
                border: `1.5px solid ${T.border}`,
                borderRadius: 10,
                padding: "10px 12px",
                fontFamily: "Manrope, sans-serif",
                fontSize: 14,
                color: T.ink,
                background: T.surface,
              }}
            />
          </div>
        )}
      </div>

      {habits.length === 0 ? (
        <EmptyState text="No habits yet. Add your first one above." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {habits.map((h) => (
            <div
              key={h.id}
              style={{
                background: T.surface,
                border: `1.5px solid ${T.border}`,
                borderRadius: 14,
                padding: "8px 8px 8px 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              {editingId === h.id ? (
                <input
                  autoFocus
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onBlur={commitEdit}
                  onKeyDown={(e) => e.key === "Enter" && commitEdit()}
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: `1.5px solid ${T.ink}`,
                    fontFamily: "Manrope, sans-serif",
                    fontSize: 15,
                    fontWeight: 600,
                    outline: "none",
                  }}
                />
              ) : (
                <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 15.5, fontWeight: 600, color: T.ink, flex: 1 }}>
                  {h.name}
                </span>
              )}

              <div style={{ display: "flex", gap: 2 }}>
                {armedDelete === h.id ? (
                  <button
                    onClick={() => {
                      deleteHabit(h.id);
                      setArmedDelete(null);
                    }}
                    style={{
                      border: "none",
                      background: T.notdone,
                      color: "#fff",
                      borderRadius: 10,
                      padding: "10px 12px",
                      fontFamily: "Manrope, sans-serif",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Confirm remove
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => startEdit(h)}
                      style={{ border: "none", background: "transparent", color: T.inkMuted, cursor: "pointer", padding: 10 }}
                      aria-label="Rename"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      onClick={() => setArmedDelete(h.id)}
                      style={{ border: "none", background: "transparent", color: T.inkFaint, cursor: "pointer", padding: 10 }}
                      aria-label="Delete"
                    >
                      <Trash2 size={17} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <p style={{ marginTop: 20, fontFamily: "Manrope, sans-serif", fontSize: 12.5, color: T.inkFaint, lineHeight: 1.5 }}>
        Removing a habit only hides it going forward — past history for your other habits stays exactly as it was.
      </p>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div
      style={{
        border: `1.5px dashed ${T.border}`,
        borderRadius: 14,
        padding: "30px 18px",
        textAlign: "center",
        fontFamily: "Manrope, sans-serif",
        fontSize: 14,
        color: T.inkMuted,
      }}
    >
      {text}
    </div>
  );
}

/* ---------------------------------------------------------
   Tab bar
--------------------------------------------------------- */
function TabBar({ screen, setScreen }) {
  const tabs = [
    { id: "today", label: "Today", icon: ListChecks },
    { id: "history", label: "History", icon: CalendarDays },
    { id: "manage", label: "Manage", icon: SlidersHorizontal },
  ];
  return (
    <div
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        maxWidth: 440,
        margin: "0 auto",
        background: "rgba(255,255,255,0.94)",
        backdropFilter: "blur(8px)",
        borderTop: `1.5px solid ${T.border}`,
        display: "flex",
        padding: "8px 10px calc(8px + env(safe-area-inset-bottom))",
      }}
    >
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = screen === t.id;
        return (
          <button
            key={t.id}
            onClick={() => setScreen(t.id)}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
              padding: "8px 4px",
              border: "none",
              background: "transparent",
              color: active ? T.ink : T.inkFaint,
              cursor: "pointer",
            }}
          >
            <Icon size={22} strokeWidth={active ? 2.4 : 2} />
            <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 11, fontWeight: active ? 800 : 600 }}>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------
   App
--------------------------------------------------------- */
export default function Habit() {
  const [loading, setLoading] = useState(true);
  const [habits, setHabits] = useState([]);
  const [records, setRecords] = useState({});
  const [screen, setScreen] = useState("today");

  useEffect(() => {
    (async () => {
      const { habits: h, records: r } = await loadStorage();
      setHabits(h);
      setRecords(r);
      setLoading(false);
    })();
  }, []);

  const finishOnboarding = useCallback((draftHabits) => {
    setHabits(draftHabits);
    persistHabits(draftHabits);
  }, []);

  const addHabit = useCallback(
    (name) => {
      setHabits((prev) => {
        const next = [...prev, { id: uid(), name }];
        persistHabits(next);
        return next;
      });
    },
    []
  );

  const renameHabit = useCallback((id, name) => {
    setHabits((prev) => {
      const next = prev.map((h) => (h.id === id ? { ...h, name } : h));
      persistHabits(next);
      return next;
    });
  }, []);

  const deleteHabit = useCallback((id) => {
    setHabits((prev) => {
      const next = prev.filter((h) => h.id !== id);
      persistHabits(next);
      return next;
    });
  }, []);

  const setStatus = useCallback((dateStr, habitId, value) => {
    setRecords((prev) => {
      const dayRecord = { ...(prev[dateStr] || {}) };
      if (value === null) {
        delete dayRecord[habitId];
      } else {
        dayRecord[habitId] = value;
      }
      const next = { ...prev, [dateStr]: dayRecord };
      persistRecords(next);
      return next;
    });
  }, []);

  const restoreData = useCallback((nextHabits, nextRecords) => {
    setHabits(nextHabits);
    setRecords(nextRecords);
    persistHabits(nextHabits);
    persistRecords(nextRecords);
  }, []);

  const containerStyle = {
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100vh",
    background: T.bg,
    fontFamily: "Manrope, sans-serif",
    position: "relative",
  };

  return (
    <div style={containerStyle}>
      <style>{FONTS}</style>
      {loading ? (
        <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: T.inkFaint }}>
          <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 13 }}>Loading…</span>
        </div>
      ) : habits.length === 0 && screen !== "manage" ? (
        <Onboarding onFinish={finishOnboarding} onRestore={restoreData} />
      ) : (
        <>
          {screen === "today" && <TodayScreen habits={habits} records={records} setStatus={setStatus} />}
          {screen === "history" && <HistoryScreen habits={habits} records={records} />}
          {screen === "manage" && (
            <ManageScreen habits={habits} records={records} addHabit={addHabit} renameHabit={renameHabit} deleteHabit={deleteHabit} restoreData={restoreData} />
          )}
          <TabBar screen={screen} setScreen={setScreen} />
        </>
      )}
    </div>
  );
}
