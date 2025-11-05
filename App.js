import { useState, useEffect } from "react";
import "./App.css"; // Make sure to update App.css accordingly

function App() {
  // ---------------- Bedtime Inputs ----------------
  const [hour, setHour] = useState("");
  const [minute, setMinute] = useState("");
  const [ampm, setAmpm] = useState("PM");

  // ---------------- Tasks ----------------
  const [tasks, setTasks] = useState([]);
  const [taskName, setTaskName] = useState("");
  const [taskDuration, setTaskDuration] = useState("");

  // ---------------- Buffers ----------------
  const BUFFER_BETWEEN = 1;
  const BUFFER_BEFORE = 1;

  const totalMinutes =
    tasks.reduce((sum, task) => sum + task.duration, 0) +
    BUFFER_BEFORE +
    (tasks.length > 1 ? (tasks.length - 1) * BUFFER_BETWEEN : 0);

  const getBedtimeMinutes = () => {
    if (!hour || !minute) return 0;
    let h = Number(hour);
    let m = Number(minute);
    if (ampm === "PM" && h !== 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return h * 60 + m;
  };

  const calculateStartTime = () => {
    const bedtimeMinutes = getBedtimeMinutes();
    const startMinutes = bedtimeMinutes - totalMinutes;
    const startH = Math.floor(startMinutes / 60) % 24;
    const startM = startMinutes % 60;
    return `${String(startH).padStart(2, "0")}:${String(startM).padStart(2, "0")}`;
  };

  const calculateTaskStartTimes = () => {
    const bedtimeMinutes = getBedtimeMinutes();
    let current = bedtimeMinutes;
    const taskTimes = [];
    for (let i = tasks.length - 1; i >= 0; i--) {
      current -= tasks[i].duration;
      taskTimes.unshift({
        name: tasks[i].name,
        startTime: current - (i === 0 ? BUFFER_BEFORE : BUFFER_BETWEEN),
        duration: tasks[i].duration,
      });
      current -= i === 0 ? BUFFER_BEFORE : BUFFER_BETWEEN;
    }

    return taskTimes.map(task => {
      const h = Math.floor(task.startTime / 60) % 24;
      const m = task.startTime % 60;
      return { 
        name: task.name, 
        startTime: `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`,
        duration: task.duration,
        startMinutes: task.startTime,
        endMinutes: task.startTime + task.duration
      };
    });
  };

  const addTask = () => {
    if (!taskName || !taskDuration) {
      alert("Please fill both fields!");
      return;
    }
    setTasks([...tasks, { name: taskName, duration: Number(taskDuration) }]);
    setTaskName("");
    setTaskDuration("");
  };

  const deleteTask = (index) => {
    const newTasks = tasks.filter((_, i) => i !== index);
    setTasks(newTasks);
  };

  const bedtimeDisplay =
    hour && minute ? `${hour.padStart(2,"0")}:${minute.padStart(2,"0")} ${ampm}` : "";

  const taskStartTimes = calculateTaskStartTimes();

  // ---------------- Notifications ----------------
  useEffect(() => {
    if (Notification.permission !== "granted" && Notification.permission !== "denied") {
      Notification.requestPermission();
    }

    const interval = setInterval(() => {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      taskStartTimes.forEach((task) => {
        const taskStart = task.startMinutes;

        if (currentMinutes === taskStart) {
          if (Notification.permission === "granted") {
            new Notification(`Time to start: ${task.name}`);
          } else {
            alert(`Time to start: ${task.name}`);
          }
        }
      });
    }, 60000);

    return () => clearInterval(interval);
  }, [taskStartTimes]);

  // ---------------- Live Task Status ----------------
  const [currentMinutes, setCurrentMinutes] = useState(
    new Date().getHours() * 60 + new Date().getMinutes()
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentMinutes(now.getHours() * 60 + now.getMinutes());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const getTaskStatus = (task) => {
    if (currentMinutes < task.startMinutes) return "Not started";
    if (currentMinutes >= task.startMinutes && currentMinutes < task.endMinutes) return "In progress";
    return "Done";
  };

  // ---------------- Display Condition ----------------
  const hasInput = hour && minute && tasks.length > 0;

  return (
    <div className="App luna-theme">
      <header className="header">
        <h1>Routinely 🌙</h1>
      </header>

      <section className="bedtime-section">
        <h2>Select Bedtime</h2>
        <div className="bedtime-inputs">
          <input
            type="number"
            placeholder="Hour"
            min="1"
            max="12"
            value={hour}
            onChange={(e) => setHour(e.target.value)}
          />
          :
          <input
            type="number"
            placeholder="Minutes"
            min="0"
            max="59"
            value={minute}
            onChange={(e) => setMinute(e.target.value)}
          />
          <select value={ampm} onChange={(e) => setAmpm(e.target.value)}>
            <option>AM</option>
            <option>PM</option>
          </select>
        </div>
        <p>Selected bedtime: {bedtimeDisplay}</p>
      </section>

      <section className="task-section">
        <h2>Add Task</h2>
        <div className="bedtime-inputs">
          <input
            type="text"
            placeholder="Task name"
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
          />
          <input
            type="number"
            placeholder="Duration (min)"
            value={taskDuration}
            onChange={(e) => setTaskDuration(e.target.value)}
          />
          <button className="add-btn" onClick={addTask}>Add Task</button>
        </div>

        <h3>Task List</h3>
        <ul className="task-list">
          {taskStartTimes.map((task, index) => (
            <li key={index} className="task-item">
              {task.name} — {task.duration} min — Start at: {task.startTime}
              <button className="delete-btn" onClick={() => deleteTask(index)}>Delete</button>
            </li>
          ))}
        </ul>

        {/* ---------------- Schedule & Total Time ---------------- */}
        {hasInput && (
          <>
            <h3>Schedule Table</h3>
            <table className="task-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Duration (min)</th>
                  <th>Start Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {taskStartTimes.map((task, index) => (
                  <tr 
                    key={index} 
                    className={`task-row ${getTaskStatus(task).toLowerCase().replace(" ", "-")}`}
                  >
                    <td>{task.name}</td>
                    <td>{task.duration}</td>
                    <td>{task.startTime}</td>
                    <td>{getTaskStatus(task)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p>Total routine time (including buffers): {totalMinutes} minutes</p>
            <p>Start routine at: <b>{calculateStartTime()}</b></p>
          </>
        )}
      </section>
    </div>
  );
}

export default App;
