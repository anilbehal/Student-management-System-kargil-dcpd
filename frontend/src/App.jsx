
import { useEffect, useState } from "react";

const API = "/api/students";
const AUTH_API = "/api/auth";

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("adminToken") || ""
  );
  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("adminInfo") || "null");
    } catch {
      return null;
    }
  });

  const [username, setUsername] = useState("behal");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const emptyStudent = {
    name: "",
    rollNumber: "",
    email: "",
    course: "CSE",
    semester: 1,
  };

  const [newStudent, setNewStudent] = useState(emptyStudent);

  const totalStudents = students.length;
  const totalCourses = new Set(students.map((s) => s.course)).size;
  const totalSemesters = new Set(students.map((s) => s.semester)).size;

  // Admin login
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);

    try {
      const response = await fetch(`${AUTH_API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminInfo", JSON.stringify(data.admin));

      setToken(data.token);
      setAdmin(data.admin);
      setPassword("");
      setMessage("Welcome to the Student Management System!");
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setLoginLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminInfo");

    setToken("");
    setAdmin(null);
    setStudents([]);
    setMessage("");
    setShowForm(false);
    setEditingId(null);
    setNewStudent(emptyStudent);
  };

  // Load students
  const fetchStudents = async (authToken = token) => {
    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error("Could not load students");
      }

      const data = await response.json();
      setStudents(data);
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStudents(token);
    }
  }, [token]);

  // Add or update student
  const saveStudent = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        editingId ? `${API}/${editingId}` : API,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...newStudent,
            semester: Number(newStudent.semester),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save student");
      }

      setMessage(
        editingId
          ? "Student updated successfully!"
          : "Student added successfully!"
      );

      setNewStudent(emptyStudent);
      setEditingId(null);
      setShowForm(false);
      await fetchStudents();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Edit student
  const editStudent = (student) => {
    setNewStudent({
      name: student.name,
      rollNumber: student.rollNumber,
      email: student.email,
      course: student.course,
      semester: student.semester,
    });

    setEditingId(student._id);
    setShowForm(true);
    setMessage("Editing student: " + student.name);
  };

  // Cancel form
  const cancelForm = () => {
    setNewStudent(emptyStudent);
    setEditingId(null);
    setShowForm(false);
    setMessage("");
  };

  // Delete student
  const deleteStudent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Delete failed");
      }

      setMessage("Student deleted successfully!");
      await fetchStudents();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Search students
  const filteredStudents = students.filter((student) =>
    [
      student.name,
      student.rollNumber,
      student.course,
      student.email,
    ].some((value) =>
      value?.toLowerCase().includes(search.toLowerCase())
    )
  );

  const styles = {
    app: {
      display: "flex",
      minHeight: "100vh",
      background: "#f3f6fb",
      color: "#1e293b",
      fontFamily: "Arial, sans-serif",
    },
    sidebar: {
      width: "230px",
      background: "#14213d",
      color: "white",
      padding: "25px 18px",
      boxSizing: "border-box",
    },
    main: { flex: 1, padding: "30px", minWidth: 0 },
    card: {
      background: "white",
      padding: "22px",
      borderRadius: "12px",
      boxShadow: "0 2px 8px #0000000a",
    },
    content: {
      background: "white",
      borderRadius: "12px",
      padding: "24px",
      overflow: "auto",
    },
    button: {
      background: "#2563eb",
      color: "white",
      border: "none",
      padding: "12px 18px",
      borderRadius: "7px",
      cursor: "pointer",
    },
    input: {
      padding: "12px",
      border: "1px solid #dbe2ea",
      borderRadius: "7px",
      flex: "1 1 180px",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      textAlign: "left",
    },
    deleteButton: {
      background: "#fee2e2",
      color: "#b91c1c",
      border: "none",
      padding: "7px 10px",
      borderRadius: "5px",
      cursor: "pointer",
    },
    editButton: {
      background: "#dbeafe",
      color: "#1d4ed8",
      border: "none",
      padding: "7px 10px",
      borderRadius: "5px",
      cursor: "pointer",
      marginRight: "6px",
    },
  };

  // Login screen
  if (!token) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "#14213d",
          fontFamily: "Arial, sans-serif",
          padding: "20px",
          boxSizing: "border-box",
        }}
      >
        <form
          onSubmit={handleLogin}
          style={{
            background: "white",
            padding: "35px",
            borderRadius: "14px",
            width: "100%",
            maxWidth: "400px",
            boxSizing: "border-box",
            boxShadow: "0 10px 30px #00000030",
          }}
        >
          <h1 style={{ textAlign: "center", color: "#14213d" }}>
            Kargil DCPD
          </h1>
          <h2 style={{ textAlign: "center" }}>Admin Login</h2>
          <p style={{ textAlign: "center", color: "#64748b" }}>
            Student Management System
          </p>

          {loginError && (
            <p style={{ color: "#dc2626" }} role="alert">
              {loginError}
            </p>
          )}

          <label>Username</label>
          <input
            style={{
              ...styles.input,
              width: "100%",
              boxSizing: "border-box",
              margin: "10px 0 20px",
            }}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />

          <label>Password</label>
          <input
            style={{
              ...styles.input,
              width: "100%",
              boxSizing: "border-box",
              margin: "10px 0 20px",
            }}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />

          <button
            type="submit"
            disabled={loginLoading}
            style={{ ...styles.button, width: "100%" }}
          >
            {loginLoading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    );
  }

  // Admin dashboard
  return (
    <div style={styles.app}>
      <aside style={styles.sidebar}>
        <h2>SMS</h2>
        <p>Student Management</p>
        <hr />
        <p>Dashboard</p>
        <p>Students</p>
        <p>Kargil DCPD</p>
        <hr />
        <p>Admin: {admin?.username || "Admin"}</p>
        <button
          onClick={handleLogout}
          style={{
            ...styles.button,
            background: "#dc2626",
            width: "100%",
            marginTop: "15px",
          }}
        >
          Logout
        </button>
      </aside>

      <main style={styles.main}>
        <header>
          <h1>Student Management Dashboard</h1>
          <p>Welcome, {admin?.username || "Admin"}</p>
        </header>

        {message && <p role="status">{message}</p>}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "20px",
            margin: "30px 0",
          }}
        >
          <div style={styles.card}>
            <h3>Total Students</h3>
            <h1>{totalStudents}</h1>
          </div>

          <div style={styles.card}>
            <h3>Total Courses</h3>
            <h1>{totalCourses}</h1>
          </div>

          <div style={styles.card}>
            <h3>Total Semesters</h3>
            <h1>{totalSemesters}</h1>
          </div>
        </div>

        <section style={styles.content}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <h2>Student Records</h2>

            <button
              style={styles.button}
              onClick={() => {
                if (showForm) {
                  cancelForm();
                } else {
                  setEditingId(null);
                  setNewStudent(emptyStudent);
                  setShowForm(true);
                }
              }}
            >
              {showForm ? "Close Form" : "+ Add Student"}
            </button>
          </div>

          {showForm && (
            <form
              onSubmit={saveStudent}
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                margin: "20px 0",
              }}
            >
              <h3 style={{ width: "100%" }}>
                {editingId ? "Edit Student Details" : "Add New Student"}
              </h3>

              <input
                style={styles.input}
                placeholder="Student Name"
                required
                value={newStudent.name}
                onChange={(e) =>
                  setNewStudent({ ...newStudent, name: e.target.value })
                }
              />

              <input
                style={styles.input}
                placeholder="Roll Number"
                required
                value={newStudent.rollNumber}
                onChange={(e) =>
                  setNewStudent({
                    ...newStudent,
                    rollNumber: e.target.value,
                  })
                }
              />

              <input
                style={styles.input}
                type="email"
                placeholder="Email"
                required
                value={newStudent.email}
                onChange={(e) =>
                  setNewStudent({ ...newStudent, email: e.target.value })
                }
              />

              <input
                style={styles.input}
                placeholder="Course"
                required
                value={newStudent.course}
                onChange={(e) =>
                  setNewStudent({ ...newStudent, course: e.target.value })
                }
              />

              <input
                style={styles.input}
                type="number"
                min="1"
                placeholder="Semester"
                required
                value={newStudent.semester}
                onChange={(e) =>
                  setNewStudent({
                    ...newStudent,
                    semester: e.target.value,
                  })
                }
              />

              <button type="submit" style={styles.button}>
                {editingId ? "Update Student" : "Save Student"}
              </button>

              <button
                type="button"
                style={styles.deleteButton}
                onClick={cancelForm}
              >
                Cancel
              </button>
            </form>
          )}

          <input
            style={{
              ...styles.input,
              width: "100%",
              boxSizing: "border-box",
              margin: "20px 0",
            }}
            placeholder="Search by name, roll number or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Student Name</th>
                  <th>Course</th>
                  <th>Email</th>
                  <th>Semester</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student._id}>
                    <td>{student.rollNumber}</td>
                    <td>{student.name}</td>
                    <td>{student.course}</td>
                    <td>{student.email}</td>
                    <td>{student.semester}</td>
                    <td>
                      <button
                        style={styles.editButton}
                        onClick={() => editStudent(student)}
                      >
                        Edit
                      </button>

                      <button
                        style={styles.deleteButton}
                        onClick={() => deleteStudent(student._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredStudents.length === 0 && (
                  <tr>
                    <td
                      colSpan="6"
                      style={{ textAlign: "center", padding: "20px" }}
                    >
                      No students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer
          style={{
            textAlign: "center",
            color: "#64748b",
            marginTop: "30px",
          }}
        >
          Student Management System | Kargil DCPD
        </footer>
      </main>
    </div>
  );
}

export default App;
