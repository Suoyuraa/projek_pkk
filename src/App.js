import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Clock,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  X,
  Play,
  Pause,
  Edit3,
  Trash
} from "lucide-react";
import "./NotesBoard.css";

// ----- helpers -----
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Root component – export default
 */
export default function NotesBoard() {
  const [notes, setNotes] = useState(() => {
    try {
      const localData = window.localStorage.getItem('notes');
      return localData ? JSON.parse(localData) : [
        {
          id: uid(),
          title: "Judul",
          items: ["masukkan teks", "masukkan teks", "masukkan teks"],
          expanded: false,
          selected: false,
          timerEnabled: false,
          timerSeconds: 0,
          timerTotal: null,
          timerRunning: false,
          dueDate: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ];
    } catch (error) {
      console.error("Failed to load notes from local storage", error);
      return [
        {
          id: uid(),
          title: "Judul",
          items: ["masukkan teks", "masukkan teks", "masukkan teks"],
          expanded: false,
          selected: false,
          timerEnabled: false,
          timerSeconds: 0,
          timerTotal: null,
          timerRunning: false,
          dueDate: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ];
    }
  });

  // Save notes to local storage whenever the notes state changes
  useEffect(() => {
    try {
      window.localStorage.setItem('notes', JSON.stringify(notes));
    } catch (error) {
      console.error("Failed to save notes to local storage", error);
    }
  }, [notes]);

  const [history, setHistory] = useState([]);

  // global timer tick
  useEffect(() => {
    const id = setInterval(() => {
      setNotes((prev) =>
        prev.map((n) => {
          if (!n.timerEnabled || !n.timerRunning || n.timerSeconds <= 0) return n;
          const next = { ...n, timerSeconds: n.timerSeconds - 1 };
          if (next.timerSeconds <= 0) {
            next.timerRunning = false;
            next.expanded = false;
            next.updatedAt = Date.now();
          }
          return next;
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const addNote = () => {
    const newNote = {
      id: uid(),
      title: "Judul",
      // Ubah baris ini untuk menambahkan item default
      items: ["masukkan teks", "masukkan teks", "masukkan teks"], 
      expanded: true,
      selected: false,
      timerEnabled: false,
      timerSeconds: 0,
      timerTotal: null,
      dueDate: null,
      timerRunning: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setNotes((prev) => [newNote, ...prev]);
  };

  const removeSelected = () => {
    const removed = notes.filter((n) => n.selected);
    if (removed.length === 0) return;
    setHistory((h) => [
      { id: uid(), ts: Date.now(), type: "delete", payload: removed.map((r) => ({ id: r.id, title: r.title })) },
      ...h,
    ]);
    setNotes((prev) => prev.filter((n) => !n.selected));
  };

  const updateNote = (id, updater) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...updater(n), updatedAt: Date.now() } : n))
    );
  };

  const toggleSelectAll = () => {
    const allSelected = notes.every((n) => n.selected);
    setNotes((prev) => prev.map((n) => ({ ...n, selected: !allSelected })));
  };

  const selectedCount = useMemo(() => notes.filter((n) => n.selected).length, [notes]);

  return (
    <div className="notes-board">
      <div className="notes-container">
        <header className="notes-header">
          <div>
            <h1>Catatan</h1>
            <p>Tambah (+), pilih dengan kotak centang, hapus (−), klik kartu untuk memperbesar & edit. Aktifkan timer jika perlu.</p>
          </div>
          <div className="header-buttons">
            <button onClick={addNote} className="btn btn-add">
              <Plus size={18} /> Tambah
            </button>
            <button
              onClick={removeSelected}
              className={`btn ${selectedCount ? "btn-delete" : "btn-disabled"}`}
              disabled={!selectedCount}
            >
              <Trash2 size={18} /> Hapus ({selectedCount})
            </button>
          </div>
        </header>

        {/* toolbar select all */}
        <div className="toolbar">
          <button onClick={toggleSelectAll} className="select-all-btn">
            {notes.every((n) => n.selected) ? <CheckSquare size={18} /> : <Square size={18} />} Pilih semua
          </button>
        </div>

        {/* board */}
        <div className="notes-grid">
          {notes.map((note) => (
            <div key={note.id} className="note-item">
              {note.expanded ? (
                <div className="note-editor-container">
                  <NoteEditor
                    note={note}
                    onClose={() => updateNote(note.id, (n) => ({ ...n, expanded: false }))}
                    onChangeTitle={(title) => updateNote(note.id, (n) => ({ ...n, title }))}
                    onAddItem={(text) => updateNote(note.id, (n) => ({ ...n, items: [...n.items, text] }))}
                    onRemoveItem={(idx) => updateNote(note.id, (n) => ({ ...n, items: n.items.filter((_, i) => i !== idx) }))}
                    onEditItem={(idx, text) => updateNote(note.id, (n) => ({ ...n, items: n.items.map((t, i) => (i === idx ? text : t)) }))}
                    onToggleSelect={() => updateNote(note.id, (n) => ({ ...n, selected: !n.selected }))}
                    onTimerToggle={(en) => updateNote(note.id, (n) => ({ ...n, timerEnabled: en, timerRunning: false }))}
                    onTimerSet={(secs) => updateNote(note.id, (n) => ({ ...n, timerSeconds: secs, timerTotal: secs }))}
                    onTimerRun={(run) => updateNote(note.id, (n) => ({ ...n, timerRunning: run }))}
                    onChangeDate={(date) => updateNote(note.id, (n) => ({ ...n, dueDate: date }))}
                  />
                </div>
              ) : (
                <div className="compact-card-container">
                  <CompactCard
                    note={note}
                    onClick={() => updateNote(note.id, (n) => ({ ...n, expanded: true }))}
                    onToggleSelect={() => updateNote(note.id, (n) => ({ ...n, selected: !n.selected }))}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* === Jam Interaktif sesuai desain kamu === */}
        <ClockPlanner />
      </div>
    </div>
  );
}

/* ================= ClockPlanner ================= */
function ClockPlanner() {
  // Struktur: { [hour: string]: Array<{id, text, minutes}> }
  const [activities, setActivities] = useState(() => {
    try {
      const raw = localStorage.getItem("clockActivities");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // waktu real-time WIB
  const [time, setTime] = useState(() => getWIB(new Date()));
  useEffect(() => {
    const t = setInterval(() => setTime(getWIB(new Date())), 1000);
    return () => clearInterval(t);
  }, []);

  // persist
  useEffect(() => {
    localStorage.setItem("clockActivities", JSON.stringify(activities));
  }, [activities]);

  // form add/edit
  const [form, setForm] = useState({ id: null, hour: 1, minutes: 0, text: "" });

  const submitForm = (e) => {
    e.preventDefault();
    const hourKey = `${form.hour}:${form.minutes.toString().padStart(2, '0')}`;
    if (!form.text.trim()) return;

    setActivities((prev) => {
      const list = prev[hourKey] ? [...prev[hourKey]] : [];
      if (form.id) {
        // edit
        const idx = list.findIndex((x) => x.id === form.id);
        if (idx !== -1) list[idx] = { ...list[idx], text: form.text.trim() };
      } else {
        list.push({ id: uid(), text: form.text.trim() });
      }
      return { ...prev, [hourKey]: list };
    });

    setForm({ id: null, hour: 1, minutes: 0, text: "" });
  };

  const startEdit = (hourKey, item) => {
    const [hour, minutes] = hourKey.split(':');
    setForm({ id: item.id, hour: parseInt(hour), minutes: parseInt(minutes), text: item.text });
  };

  const removeItem = (hourKey, id) => {
    setActivities((prev) => {
      const list = (prev[hourKey] || []).filter((x) => x.id !== id);
      const next = { ...prev };
      if (list.length) next[hourKey] = list;
      else delete next[hourKey];
      return next;
    });
    if (form.id === id) setForm({ id: null, hour: 1, minutes: 0, text: "" });
  };

  // geometry
  const size = 340;
  const radius = 130;
  const center = { x: size / 2, y: size / 2 };
  
  // Fungsi untuk mengonversi jam dan menit ke derajat
  const timeToAngleDeg = (hour, minutes) => {
    // Setiap jam = 30 derajat, setiap menit = 0.5 derajat
    return minutes * 6;;
  };
  
  const polarToXY = (angleDeg, r) => {
    const rad = (Math.PI / 180) * (angleDeg - 90);
    return { x: center.x + r * Math.cos(rad), y: center.y + r * Math.sin(rad) };
  };

  // current time hands
  const hourDeg = timeToAngleDeg(time.getHours(), time.getMinutes());
  const minuteDeg = time.getMinutes() * 6;

  return (
    <div className="clock-wrapper">
      <div className="clock-planner-header">
        <h2>Perencana Waktu</h2>
        <div className="current-time-display">
          <Clock size={16} />
          <span>WITA: {time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
        </div>
      </div>

      <div className="clock-and-list">
        {/* Clock SVG */}
        <div className="clock-container">
          <svg className="clock-svg" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* border */}
            <circle cx={center.x} cy={center.y} r={radius} className="clock-border" fill="white" />
            
            numbers
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => {
              const p = polarToXY(n * 30, radius - 20);
              return (
                <text
                  key={n}
                  x={p.x}
                  y={p.y}
                  className="clock-number"
                  textAnchor="middle"
                  alignmentBaseline="middle"
                >
                  {n}
                </text>
              );
            })}

            {/* activity markers - garis sederhana tanpa panah */}
            {Object.entries(activities).flatMap(([timeKey, list]) => {
              const [hour, minutes] = timeKey.split(':').map(Number);
              const angleDeg = timeToAngleDeg(hour, minutes);
              
              return list.map((item) => {
                const lineEnd = polarToXY(angleDeg, radius - 10);
                const textPos = polarToXY(angleDeg, radius - 25);
                
                return (
                  <g key={item.id}>
                    <line
                      x1={center.x}
                      y1={center.y}
                      x2={lineEnd.x}
                      y2={lineEnd.y}
                      className="activity-line"
                      strokeWidth="2"
                    />
                    <text
                      x={textPos.x - 5}
                      y={textPos.y + 15}
                      className="activity-text"
                      textAnchor="middle"
                      alignmentBaseline="middle"
                      fontSize="10"
                    >
                      {item.text}
                    </text>
                  </g>
                );
              });
            })}

            {/* current time hands */}
            <line
              x1={center.x}
              y1={center.y}
              x2={polarToXY(hourDeg, radius * 0.5).x}
              y2={polarToXY(hourDeg, radius * 0.5).y}
              className="hand-hour"
              strokeWidth="4"
            />
            <line
              x1={center.x}
              y1={center.y}
              x2={polarToXY(minuteDeg, radius * 0.8).x}
              y2={polarToXY(minuteDeg, radius * 0.8).y}
              className="hand-minute"
              strokeWidth="2"
            />
            <circle cx={center.x} cy={center.y} r="4" fill="black" />
            
            {/* center circle with current time ini jika ingin ada angka di tengah jamnya */}
            {/* <text
              x={center.x}
              y={center.y}
              className="center-time"
              textAnchor="middle"
              alignmentBaseline="middle"
              fontSize="12"
            >
              {time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
            </text> */}
          </svg>
        </div>

        {/* list + form */}
        <div className="clock-controls">
          <form onSubmit={submitForm} className="clock-form">
            <div className="time-inputs">
              <select
                value={form.hour}
                onChange={(e) => setForm({...form, hour: parseInt(e.target.value)})}
                className="time-select"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                  <option key={h} value={h}>{h.toString().padStart(2, '0')}</option>
                ))}
              </select>
              <span>:</span>
              <select
                value={form.minutes}
                onChange={(e) => setForm({...form, minutes: parseInt(e.target.value)})}
                className="time-select"
              >
                {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                  <option key={m} value={m}>{m.toString().padStart(2, '0')}</option>
                ))}
              </select>
            </div>
            
            <input
              placeholder="Keterangan aktivitas"
              value={form.text}
              onChange={(e) => setForm({...form, text: e.target.value})}
              className="activity-input"
            />
            
            <div className="form-buttons">
              <button type="submit" className="btn btn-add">
                {form.id ? <Edit3 size={14} /> : <Plus size={14} />}
                {form.id ? "Simpan" : "Tambah"}
              </button>
              {form.id && (
                <button
                  type="button"
                  className="btn btn-cancel"
                  onClick={() => setForm({ id: null, hour: 1, minutes: 0, text: "" })}
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          {/* daftar aktivitas */}
          <div className="activities-list">
            <h3>Jadwal Aktivitas</h3>
            {Object.keys(activities).length === 0 ? (
              <div className="empty-state">Belum ada aktivitas</div>
            ) : (
              <div className="activities-container">
                {Object.entries(activities)
                  .sort(([timeA], [timeB]) => timeA.localeCompare(timeB))
                  .map(([timeKey, list]) =>
                    list.map((item) => (
                      <div key={item.id} className="activity-item">
                        <span className="activity-time">{timeKey}</span>
                        <span className="activity-desc">{item.text}</span>
                        <div className="activity-actions">
                          <button
                            onClick={() => startEdit(timeKey, item)}
                            className="icon-btn"
                            title="Edit"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => removeItem(timeKey, item.id)}
                            className="icon-btn"
                            title="Hapus"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= CompactCard ================= */
function CompactCard({ note, onClick, onToggleSelect }) {
  const getDueDateStatus = () => {
    if (!note.dueDate) return null;

    const now = new Date();
    const dueDate = new Date(note.dueDate);
    const diffTime = dueDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let colorClass = "due-date-gray";
    let text = "";

    if (diffDays < 0) {
      colorClass = "due-date-red-dark";
      text = `${Math.abs(diffDays)} hari lalu`;
    } else if (diffDays === 0) {
      colorClass = "due-date-red-dark";
      text = "Hari ini";
    } else if (diffDays === 1) {
      colorClass = "due-date-red";
      text = "Besok";
    } else if (diffDays <= 2) {
      colorClass = "due-date-orange";
      text = `${diffDays} hari lagi`;
    } else {
      colorClass = "due-date-green";
      text = `${diffDays} hari lagi`;
    }

    return { colorClass, text };
  };

  const dueDateStatus = getDueDateStatus();

  return (
    <div className="compact-card-wrapper">
      <div className="checkbox-container">
        <label className="checkbox-label">
          <input
            type="checkbox"
            className="checkbox-input"
            checked={note.selected}
            onChange={(e) => {
              e.stopPropagation();
              onToggleSelect();
            }}
            onClick={(e) => e.stopPropagation()}
          />
          <span className="checkbox-text">Pilih</span>
        </label>
      </div>

      <button onClick={onClick} className="compact-card">
        <div className="card-content">
          <h3 className="card-title">
            {note.title || "(Tanpa judul)"}
          </h3>
          <div className="card-items">
            {note.items.length === 0 ? (
              <div className="empty-state">(Kosong)</div>
            ) : (
              // <ol className="items-list scrollable">
              //   {note.items.slice(0, 4).map((item, i) => (
              //     <li key={i} className="item-text">
              //       {item.length > 40 ? `${item.substring(0, 40)}...` : item}
              //     </li>
              //     <li key={i} className="item-text">{item}</li>
              //   ))}
              //   {note.items.length > 4 && (
              //     <li className="more-items">+{note.items.length - 4} lainnya...</li>
              //   )}
              // </ol>
              <ol className="items-list scrollable">
  {note.items.map((item, i) => (
    <li key={i} className="item-text">{item}</li>
  ))}
</ol>

            )}
          </div>
        </div>

        <div className="card-footer">
          <div className="footer-info">
            <div className="timer-info">
              <Clock size={12} />
              {note.timerEnabled ? (
                <span className="timer-text">{formatSeconds(note.timerSeconds)}</span>
              ) : (
                <span>Timer off</span>
              )}
            </div>
            <div className="expand-info">
              <ChevronDown size={14} />
              <span>Buka</span>
            </div>
          </div>
          {dueDateStatus && (
            <div className={`due-date ${dueDateStatus.colorClass}`}>
              📅 {dueDateStatus.text}
            </div>
          )}
        </div>
      </button>
    </div>
  );
}

/* ================= NoteEditor ================= */
function NoteEditor({
  note,
  onClose,
  onChangeTitle,
  onChangeDate,
  onAddItem,
  onRemoveItem,
  onEditItem,
  onToggleSelect,
  onTimerToggle,
  onTimerSet,
  onTimerRun,
}) {
  const [newItem, setNewItem] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const startTimer = () => {
    if (!note.timerTotal) return;
    onTimerRun(true);
  };
  const pauseTimer = () => onTimerRun(false);

  return (
    <div className="note-editor">
      <div className="editor-header">
        <div className="header-left">
          <label className="checkbox-label">
            <input
              type="checkbox"
              className="checkbox-input"
              checked={note.selected}
              onChange={onToggleSelect}
            />
            <span className="checkbox-text">Pilih</span>
          </label>
          <ChevronUp size={16} className="chevron-icon" />
          <span className="header-hint">Klik panah untuk menutup</span>
        </div>
        <button onClick={onClose} className="close-btn">
          <X size={14} /> Tutup
        </button>
      </div>

      <div className="editor-content">
        <input
          value={note.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Judul"
          className="title-input"
        />

        <div className="items-section">
          <label className="section-label">Isi catatan</label>
          <ol className="items-editor-list">
            {note.items.map((t, i) => (
              <li key={i} className="item-editor">
                <input
                  value={t}
                  onChange={(e) => onEditItem(i, e.target.value)}
                  className="item-input"
                />
                <button
                  className="remove-item-btn"
                  onClick={() => onRemoveItem(i)}
                >
                  Hapus
                </button>
              </li>
            ))}
          </ol>
          <div className="add-item-container">
            <input
              ref={inputRef}
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Tulis item baru"
              className="new-item-input"
              onKeyDown={(e) => {
                if (e.key === "Enter" && newItem.trim()) {
                  onAddItem(newItem.trim());
                  setNewItem("");
                }
              }}
            />
            <button
              className="add-item-btn"
              onClick={() => {
                if (!newItem.trim()) return;
                onAddItem(newItem.trim());
                setNewItem("");
              }}
            >
              Tambah
            </button>
          </div>
        </div>

        <div className="timer-section">
          <div className="timer-header">
            <div className="timer-title">
              <Clock size={18} />
              <span>Timer</span>
              <span className="timer-status">{note.timerEnabled ? formatSeconds(note.timerSeconds) : "Off"}</span>
            </div>
            <Toggle
              checked={note.timerEnabled}
              onChange={(v) => onTimerToggle(v)}
            />
          </div>

          {note.timerEnabled && (
            <div className="timer-controls">
              <input
                type="number"
                min={1}
                placeholder="Detik"
                className="timer-input"
                value={note.timerTotal ?? ""}
                onChange={(e) => onTimerSet(Number(e.target.value || 0))}
              />
              {!note.timerRunning ? (
                <button
                  onClick={startTimer}
                  disabled={!note.timerTotal}
                  className={`timer-btn ${note.timerTotal ? "timer-btn-active" : "timer-btn-disabled"}`}
                >
                  <Play size={16} /> Mulai
                </button>
              ) : (
                <button onClick={pauseTimer} className="timer-btn timer-btn-active">
                  <Pause size={16} /> Jeda
                </button>
              )}
            </div>
          )}
        </div>

        <div className="date-section">
          <div className="date-header">
            <div className="date-title">
              <span className="date-emoji">📅</span>
              <span>Tanggal Target</span>
              {note.dueDate && (
                <span className={`date-status ${getDueDateColor(note.dueDate)}`}>
                  {getDueDateText(note.dueDate)}
                </span>
              )}
            </div>
          </div>
          <input
            type="date"
            className="date-input"
            value={
              note.dueDate
                ? new Date(note.dueDate).toISOString().split("T")[0]
                : ""
            }
            onChange={(e) => {
              const dateValue = e.target.value;
              onChangeDate(dateValue ? new Date(dateValue).getTime() : null);
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* ================= Toggle ================= */
function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`toggle ${checked ? "toggle-on" : "toggle-off"}`}
      aria-pressed={checked}
      type="button"
    >
      <span className={`toggle-handle ${checked ? "toggle-handle-on" : "toggle-handle-off"}`} />
    </button>
  );
}

/* ===== Utils untuk Notes ===== */
function formatSeconds(s) {
  const sec = Math.max(0, Math.floor(s || 0));
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function getDueDateColor(dueDate) {
  if (!dueDate) return "due-date-gray";

  const now = new Date();
  const due = new Date(dueDate);
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "due-date-red-dark";
  if (diffDays === 0) return "due-date-red-dark";
  if (diffDays === 1) return "due-date-red";
  if (diffDays <= 2) return "due-date-orange";
  return "due-date-green";
}

function getDueDateText(dueDate) {
  if (!dueDate) return "";

  const now = new Date();
  const due = new Date(dueDate);
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return `${Math.abs(diffDays)} hari lalu`;
  if (diffDays === 0) return "Hari ini";
  if (diffDays === 1) return "Besok";
  return `${diffDays} hari lagi`;
}

/* ===== Utils WIB ===== */
function getWIB(date) {
  // WIB = UTC+7. Ambil UTC time lalu tambahkan 7 jam.
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  return new Date(utc + 8 * 3600000);
}