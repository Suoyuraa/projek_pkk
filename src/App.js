import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Clock, CheckSquare, Square, ChevronDown, ChevronUp, X, Play, Pause } from "lucide-react";
import "./NotesBoard.css"; // Import file CSS

// ----- helpers -----
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// ----- types (JSDoc) -----
/**
 * @typedef {Object} Note
 * @property {string} id
 * @property {string} title
 * @property {string[]} items
 * @property {boolean} expanded
 * @property {boolean} selected
 * @property {boolean} timerEnabled
 * @property {number} timerSeconds
 * @property {number|null} timerTotal
 * @property {boolean} timerRunning
 * @property {number|null} dueDate
 * @property {number} createdAt
 * @property {number} updatedAt
 */

/**
 * Root component – export default for Canvas preview
 */
export default function NotesBoard() {
  const [notes, setNotes] = useState([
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
  ]);

  const [history, setHistory] = useState([]);

  // global timer tick
  useEffect(() => {
    const id = setInterval(() => {
      setNotes((prev) =>
        prev.map((n) => {
          if (!n.timerEnabled || !n.timerRunning || n.timerSeconds <= 0) return n;
          const next = { ...n, timerSeconds: n.timerSeconds - 1 };
          if (next.timerSeconds <= 0) {
            // stop & collapse when finished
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
      items: [],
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
      </div>
    </div>
  );
}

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
      {/* Checkbox di atas */}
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
      
      {/* Card content */}
      <button onClick={onClick} className="compact-card">
        <div className="card-content">
          <h3 className="card-title">
            {note.title || "(Tanpa judul)"}
          </h3>
          <div className="card-items">
            {note.items.length === 0 ? (
              <div className="empty-state">(Kosong)</div>
            ) : (
              <ol className="items-list">
                {note.items.slice(0, 4).map((item, i) => (
                  <li key={i} className="item-text">
                    {item.length > 40 ? `${item.substring(0, 40)}...` : item}
                  </li>
                ))}
                {note.items.length > 4 && (
                  <li className="more-items">+{note.items.length - 4} lainnya...</li>
                )}
              </ol>
            )}
          </div>
        </div>
        
        {/* Footer info */}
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

        {/* items */}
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

        {/* timer */}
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

        {/* tanggal target */}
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

function InteractiveClock() {
  const [notes, setNotes] = useState(() => {
    const saved = localStorage.getItem("clockNotes");
    return saved ? JSON.parse(saved) : {};
  });

  const [time, setTime] = useState(new Date());

  // Update waktu WIB setiap detik
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const wibTime = new Date(
        now.getTime() +
          7 * 60 * 60 * 1000 -
          now.getTimezoneOffset() * 60 * 1000
      );
      setTime(wibTime);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Simpan catatan ke localStorage setiap kali notes berubah
  useEffect(() => {
    localStorage.setItem("clockNotes", JSON.stringify(notes));
  }, [notes]);

  // Fungsi klik angka jam
  const handleClickHour = (hour) => {
    const currentText = notes[hour] || "";
    const newText = prompt(
      `Keterangan untuk jam ${hour}:`,
      currentText
    );
    if (newText !== null) {
      setNotes((prev) => ({
        ...prev,
        [hour]: newText.trim(),
      }));
    }
  };

  const radius = 100;
  const center = { x: 150, y: 150 };

  // Posisi angka jam
  const getPos = (num) => {
    const angle = (Math.PI / 6) * (num - 3);
    return {
      x: center.x + radius * Math.cos(angle),
      y: center.y + radius * Math.sin(angle),
    };
  };

  // Sudut jarum jam & menit
  const hourAngle =
    ((time.getHours() % 12) + time.getMinutes() / 60) * 30;
  const minuteAngle = time.getMinutes() * 6;

  const getHandPos = (angle, length) => {
    const rad = (Math.PI / 180) * angle;
    return {
      x: center.x + length * Math.cos(rad - Math.PI / 2),
      y: center.y + length * Math.sin(rad - Math.PI / 2),
    };
  };

  return (
    <div className="clock-container">
      {/* Jam analog */}
      <div className="clock-wrapper">
        <svg width="300" height="300" className="clock-svg">
          <circle
            cx={center.x}
            cy={center.y}
            r={radius}
            className="clock-border"
          />
          {[...Array(12)].map((_, i) => {
            const num = i + 1;
            const pos = getPos(num);
            return (
              <text
                key={num}
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                alignmentBaseline="middle"
                className="clock-number"
                onClick={() => handleClickHour(num)}
              >
                {num}
              </text>
            );
          })}

          {/* Jarum jam */}
          <line
            x1={center.x}
            y1={center.y}
            x2={getHandPos(hourAngle, radius * 0.5).x}
            y2={getHandPos(hourAngle, radius * 0.5).y}
            className="hand-hour"
          />
          {/* Jarum menit */}
          <line
            x1={center.x}
            y1={center.y}
            x2={getHandPos(minuteAngle, radius * 0.8).x}
            y2={getHandPos(minuteAngle, radius * 0.8).y}
            className="hand-minute"
          />
          <circle cx={center.x} cy={center.y} r="4" fill="black" />
        </svg>
      </div>

      {/* Keterangan jam */}
      <div className="clock-info">
        <h3>Waktu (WIB): {time.toLocaleTimeString("id-ID")}</h3>
        <ol>
          {Object.entries(notes).map(([hour, text]) => (
            <li key={hour}>
              {hour}. {text || "(kosong)"}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
