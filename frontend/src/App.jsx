
import { useEffect, useMemo, useState } from "react";

const API = "/api/students";
const AUTH_API = "/api/auth";

const emptyStudent = {
  name: "",
  rollNumber: "",
  email: "",
  course: "CSE",
  semester: 1,
};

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
  const [newStudent, setNewStudent] = useState(emptyStudent);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");

  // Theme colors
  const colors = {
    navy: "#14213d",
    blue: "#2563eb",
    lightBlue: "#eff6ff",
    green: "#16a34a",
    red: "#dc2626",
    background: "#f4f7fb",
    text: "#1e293b",
    muted: "#64748b",
    border: "#e2e8f0",
    white: "#ffffff",
  };

  // Authentication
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
      setMessage("Welcome to Student Management System!");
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

  // Fetch students
  const fetchStudents = async () => {
    setLoading(true);

    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error("Unable to load student records");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Unexpected student data received");
      }

      setStudents(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStudents();
    }
  }, [token]);

  // Dashboard statistics
  const totalStudents = students.length;

  const totalCourses = new Set(
    students.map((s) => s.course).filter(Boolean)
  ).size;

  const totalSemesters = new Set(
    students.map((s) => s.semester).filter((s) => s != null)
  ).size;

  // Course distribution
  const courseStats = useMemo(() => {
    const counts = {};

    students.forEach((student) => {
      const course = student.course || "Unspecified";
      counts[course] = (counts[course] || 0) + 1;
    });

    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [students]);

  // Semester distribution
  const semesterStats = useMemo(() => {
    const counts = {};

    students.forEach((student) => {
      const semester = student.semester ?? "Unspecified";
      const label =
        semester === "Unspecified"
          ? semester
          : `Semester ${semester}`;

      counts[label] = (counts[label] || 0) + 1;
    });

    return Object.entries(counts).sort((a, b) => {
      if (a[0] === "Unspecified") return 1;
      if (b[0] === "Unspecified") return -1;
      return Number(a[0].replace("Semester ", "")) -
        Number(b[0].replace("Semester ", ""));
    });
  }, [students]);

  // Save student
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
      name: student.name || "",
      rollNumber: student.rollNumber || "",
      email: student.email || "",
      course: student.course || "CSE",
      semester: student.semester || 1,
    });

    setEditingId(student._id);
    setShowForm(true);
    setActivePage("Students");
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

  // Search
  const filteredStudents = students.filter((student) =>
    [
      student.name,
      student.rollNumber,
      student.course,
      student.email,
      String(student.semester),
    ].some((value) =>
      String(value || "").toLowerCase().includes(search.toLowerCase())
    )
  );

  // Shared styles
  const buttonStyle = {
    background: colors.blue,
    color: "white",
    border: "none",
    padding: "11px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
  };

  const inputStyle = {
    padding: "12px 14px",
    border: `1px solid ${colors.border}`,
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    minWidth: 0,
    boxSizing: "border-box",
  };

  const cardStyle = {
    background: colors.white,
    padding: "23px",
    borderRadius: "14px",
    border: `1px solid ${colors.border}`,
    boxShadow: "0 3px 12px rgba(15,23,42,0.04)",
    minWidth: 0,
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
          background: colors.navy,
          padding: "20px",
          fontFamily: "Arial, sans-serif",
          boxSizing: "border-box",
        }}
      >
        <form
          onSubmit={handleLogin}
          style={{
            background: "white",
            padding: "38px",
            borderRadius: "16px",
            width: "100%",
            maxWidth: "410px",
            boxSizing: "border-box",
            boxShadow: "0 15px 40px #00000030",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <div
              style={{
                background: colors.navy,
                color: "white",
                width: "65px",
                height: "65px",
                borderRadius: "16px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                fontSize: "25px",
                fontWeight: "bold",
                margin: "0 auto 15px",
              }}
            >
              SMS
            </div>

            <h1 style={{ color: colors.navy, margin: "0 0 8px" }}>
              Kargil DCPD
            </h1>

            <h2 style={{ fontSize: "20px", margin: "0 0 8px" }}>
              Admin Login
            </h2>

            <p style={{ color: colors.muted, fontSize: "14px" }}>
              Student Management System
            </p>
          </div>

          {loginError && (
            <p
              style={{ color: colors.red, fontSize: "14px" }}
              role="alert"
            >
              {loginError}
            </p>
          )}

          <label style={{ fontWeight: "600", fontSize: "14px" }}>
            Username
          </label>

          <input
            style={{ ...inputStyle, width: "100%", margin: "9px 0 20px" }}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />

          <label style={{ fontWeight: "600", fontSize: "14px" }}>
            Password
          </label>

          <input
            style={{ ...inputStyle, width: "100%", margin: "9px 0 22px" }}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />

          <button
            type="submit"
            disabled={loginLoading}
            style={{ ...buttonStyle, width: "100%", padding: "14px" }}
          >
            {loginLoading ? "Logging in..." : "Login to Dashboard"}
          </button>
        </form>
      </div>
    );
  }

  // Dashboard
  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: colors.background,
        color: colors.text,
        fontFamily: "Arial, sans-serif",
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          width: "245px",
          flexShrink: 0,
          background: colors.navy,
          color: "white",
          padding: "25px 17px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ padding: "5px 10px 25px" }}>
          <h2 style={{ margin: 0, fontSize: "27px" }}>SMS.</h2>
          <p style={{ color: "#cbd5e1", fontSize: "13px" }}>
            Kargil DCPD
          </p>
        </div>

        <hr style={{ borderColor: "#334155" }} />

        <p style={{ color: "#94a3b8", fontSize: "11px", marginTop: "25px" }}>
          MAIN MENU
        </p>

        {["Dashboard", "Students"].map((page) => (
          <button
            key={page}
            onClick={() => {
              setActivePage(page);
              setMessage("");
              if (page === "Dashboard") {
                setShowForm(false);
                setEditingId(null);
              }
            }}
            style={{
              display: "block",
              width: "100%",
              textAlign: "left",
              padding: "13px 14px",
              marginBottom: "7px",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              background:
                activePage === page ? colors.blue : "transparent",
              color: "white",
              fontSize: "14px",
              fontWeight: "600",
            }}
          >
            {page === "Dashboard" ? "▦  " : "▤  "}
            {page}
          </button>
        ))}

        <div
          style={{
            marginTop: "35px",
            padding: "15px",
            background: "#ffffff12",
            borderRadius: "10px",
          }}
        >
          <p style={{ fontSize: "12px", color: "#94a3b8" }}>
            LOGGED IN AS
          </p>
          <strong>{admin?.username || "Admin"}</strong>
        </div>

        <button
          onClick={handleLogout}
          style={{
            ...buttonStyle,
            background: "#dc2626",
            width: "100%",
            marginTop: "25px",
          }}
        >
          Logout
        </button>
      </aside>

      {/* Main content */}
      <main
        style={{
          flex: 1,
          padding: "30px",
          minWidth: 0,
          boxSizing: "border-box",
        }}
      >
        {/* Header */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "30px",
          }}
        >
          <div>
            <p
              style={{
                color: colors.muted,
                fontSize: "13px",
                margin: "0 0 7px",
              }}
            >
              KARGIL DCPD / ADMINISTRATION
            </p>

            <h1 style={{ margin: 0, fontSize: "27px" }}>
              {activePage === "Dashboard"
                ? "Admin Dashboard"
                : "Student Management"}
            </h1>

            <p style={{ color: colors.muted, fontSize: "14px" }}>
              Welcome back, {admin?.username || "Admin"}
            </p>
          </div>

          <button
            onClick={fetchStudents}
            style={{
              ...buttonStyle,
              background: colors.navy,
            }}
          >
            ↻ Refresh Data
          </button>
        </header>

        {message && (
          <div
            role="status"
            style={{
              padding: "13px 16px",
              borderRadius: "8px",
              background: "#eff6ff",
              color: "#1d4ed8",
              marginBottom: "20px",
              fontSize: "14px",
            }}
          >
            {message}
          </div>
        )}

        {/* Statistics */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "18px",
            marginBottom: "25px",
          }}
        >
          {[
            {
              title: "Total Students",
              value: totalStudents,
              icon: "♟",
              color: "#2563eb",
              bg: "#eff6ff",
            },
            {
              title: "Total Courses",
              value: totalCourses,
              icon: "▤",
              color: "#16a34a",
              bg: "#f0fdf4",
            },
            {
              title: "Total Semesters",
              value: totalSemesters,
              icon: "▦",
              color: "#9333ea",
              bg: "#faf5ff",
            },
          ].map((item) => (
            <div
              key={item.title}
              style={{
                ...cardStyle,
                display: "flex",
                alignItems: "center",
                gap: "16px",
              }}
            >
              <div
                style={{
                  width: "53px",
                  height: "53px",
                  borderRadius: "13px",
                  background: item.bg,
                  color: item.color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "25px",
                  flexShrink: 0,
                }}
              >
                {item.icon}
              </div>

              <div>
                <p
                  style={{
                    margin: "0 0 8px",
                    color: colors.muted,
                    fontSize: "13px",
                  }}
                >
                  {item.title}
                </p>
                <h2 style={{ margin: 0, fontSize: "27px" }}>
                  {item.value}
                </h2>
              </div>
            </div>
          ))}
        </div>

        {/* Dashboard analytics */}
        {activePage === "Dashboard" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
              marginBottom: "25px",
            }}
          >
            {/* Course chart */}
            <section style={cardStyle}>
              <h2 style={{ fontSize: "18px", marginTop: 0 }}>
                Course Distribution
              </h2>

              <p style={{ color: colors.muted, fontSize: "13px" }}>
                Students enrolled in each course
              </p>

              {courseStats.map(([course, count]) => (
                <div key={course} style={{ marginBottom: "19px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "8px",
                      fontSize: "13px",
                    }}
                  >
                    <strong>{course}</strong>
                    <span>{count} students</span>
                  </div>

                  <div
                    style={{
                      height: "10px",
                      background: "#e2e8f0",
                      borderRadius: "20px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${(count / Math.max(totalStudents, 1)) * 100}%`,
                        background: colors.blue,
                        borderRadius: "20px",
                      }}
                    />
                  </div>
                </div>
              ))}

              {courseStats.length === 0 && (
                <p style={{ color: colors.muted }}>
                  No course data available.
                </p>
              )}
            </section>

            {/* Semester chart */}
            <section style={cardStyle}>
              <h2 style={{ fontSize: "18px", marginTop: 0 }}>
                Semester Distribution
              </h2>

              <p style={{ color: colors.muted, fontSize: "13px" }}>
                Students across semesters
              </p>

              {semesterStats.map(([semester, count]) => (
                <div key={semester} style={{ marginBottom: "19px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "8px",
                      fontSize: "13px",
                    }}
                  >
                    <strong>{semester}</strong>
                    <span>{count} students</span>
                  </div>

                  <div
                    style={{
                      height: "10px",
                      background: "#e2e8f0",
                      borderRadius: "20px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${(count / Math.max(totalStudents, 1)) * 100}%`,
                        background: colors.green,
                        borderRadius: "20px",
                      }}
                    />
                  </div>
                </div>
              ))}

              {semesterStats.length === 0 && (
                <p style={{ color: colors.muted }}>
                  No semester data available.
                </p>
              )}
            </section>
          </div>
        )}

        {/* Student records */}
        {(activePage === "Students" || activePage === "Dashboard") && (
          <section style={cardStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "15px",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2 style={{ margin: "0 0 5px", fontSize: "20px" }}>
                  Student Records
                </h2>
                <p style={{ margin: 0, color: colors.muted, fontSize: "13px" }}>
                  Manage all registered students
                </p>
              </div>

              <button
                style={buttonStyle}
                onClick={() => {
                  if (showForm) {
                    cancelForm();
                  } else {
                    setEditingId(null);
                    setNewStudent(emptyStudent);
                    setShowForm(true);
                    setActivePage("Students");
                  }
                }}
              >
                {showForm ? "Close Form" : "+ Add Student"}
              </button>
            </div>

            {/* Add/Edit form */}
            {showForm && (
              <form
                onSubmit={saveStudent}
                style={{
                  background: "#f8fafc",
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "20px",
                  marginBottom: "22px",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "13px",
                }}
              >
                <h3 style={{ gridColumn: "1 / -1", margin: 0 }}>
                  {editingId ? "Edit Student" : "Add New Student"}
                </h3>

                <input
                  style={inputStyle}
                  placeholder="Student Name"
                  required
                  value={newStudent.name}
                  onChange={(e) =>
                    setNewStudent({ ...newStudent, name: e.target.value })
                  }
                />

                <input
                  style={inputStyle}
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
                  style={inputStyle}
                  type="email"
                  placeholder="Email Address"
                  required
                  value={newStudent.email}
                  onChange={(e) =>
                    setNewStudent({ ...newStudent, email: e.target.value })
                  }
                />

                <input
                  style={inputStyle}
                  placeholder="Course"
                  required
                  value={newStudent.course}
                  onChange={(e) =>
                    setNewStudent({ ...newStudent, course: e.target.value })
                  }
                />

                <input
                  style={inputStyle}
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

                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <button type="submit" style={buttonStyle}>
                    {editingId ? "Update Student" : "Save Student"}
                  </button>

                  <button
                    type="button"
                    onClick={cancelForm}
                    style={{
                      ...buttonStyle,
                      background: "#64748b",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Search */}
            <input
              style={{
                ...inputStyle,
                width: "100%",
                marginBottom: "20px",
              }}
              placeholder="Search by student name, roll number, email or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {/* Table */}
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  fontSize: "13px",
                  minWidth: "700px",
                }}
              >
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    {[
                      "Roll Number",
                      "Student Name",
                      "Course",
                      "Email",
                      "Semester",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "15px 12px",
                          borderBottom: `1px solid ${colors.border}`,
                          color: colors.muted,
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student._id}>
                      <td style={cellStyle}>{student.rollNumber}</td>
                      <td style={cellStyle}>
                        <strong>{student.name}</strong>
                      </td>
                      <td style={cellStyle}>{student.course}</td>
                      <td style={cellStyle}>{student.email}</td>
                      <td style={cellStyle}>{student.semester}</td>

                      <td style={cellStyle}>
                        <button
                          onClick={() => editStudent(student)}
                          style={{
                            border: "none",
                            background: "#dbeafe",
                            color: "#1d4ed8",
                            padding: "7px 10px",
                            borderRadius: "5px",
                            cursor: "pointer",
                            marginRight: "6px",
                          }}
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteStudent(student._id)}
                          style={{
                            border: "none",
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "7px 10px",
                            borderRadius: "5px",
                            cursor: "pointer",
                          }}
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
                        style={{
                          textAlign: "center",
                          padding: "30px",
                          color: colors.muted,
                        }}
                      >
                        {loading ? "Loading students..." : "No students found."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p
              style={{
                color: colors.muted,
                fontSize: "12px",
                marginTop: "18px",
              }}
            >
              Showing {filteredStudents.length} of {totalStudents} students
            </p>
          </section>
        )}

        <footer
          style={{
            textAlign: "center",
            color: colors.muted,
            fontSize: "12px",
            marginTop: "30px",
            paddingBottom: "15px",
          }}
        >
          Student Management System | Kargil DCPD
          <br />
          Chandigarh University
        </footer>
      </main>
    </div>
  );
}

const cellStyle = {
  padding: "14px 12px",
  borderBottom: "1px solid #e2e8f0",
  whiteSpace: "nowrap",
};

export default App;
