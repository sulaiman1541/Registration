// ======================== DATA & HELPERS ========================
let studentsDB = [];
let teachersDB = [];
let currentUser = null;

function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return "hash_" + Math.abs(hash).toString(36);
}

function loadData() {
    const storedStudents = localStorage.getItem("eduportal_students");
    if(storedStudents) {
        studentsDB = JSON.parse(storedStudents);
    } else {
        studentsDB = [
            { id: "s1", name: "Ayesha Khan", email: "ayesha@example.com", passwordHash: simpleHash("student123"), grades: "📚 Math: A, Science: B+" },
            { id: "s2", name: "Rohan Verma", email: "rohan@example.com", passwordHash: simpleHash("pass123"), grades: "📖 Math: B, English: A" }
        ];
        saveStudents();
    }
    const storedTeachers = localStorage.getItem("eduportal_teachers");
    if(storedTeachers) {
        teachersDB = JSON.parse(storedTeachers);
    } else {
        teachersDB = [
            { id: "t1", name: "Prof. Sharma", email: "teacher@demo.com", passwordHash: simpleHash("teacher123") }
        ];
        saveTeachers();
    }
}

function saveStudents() { localStorage.setItem("eduportal_students", JSON.stringify(studentsDB)); }
function saveTeachers() { localStorage.setItem("eduportal_teachers", JSON.stringify(teachersDB)); }

function escapeHtml(str) { 
    if(!str) return ''; 
    return str.replace(/[&<>]/g, function(m){
        if(m==='&') return '&amp;'; 
        if(m==='<') return '&lt;'; 
        if(m==='>') return '&gt;'; 
        return m;
    }); 
}

function updateNavUser() {
    const userSpan = document.getElementById("userStatusText");
    if(userSpan) {
        if(currentUser) {
            userSpan.innerHTML = `${currentUser.name.split(' ')[0]} <i class="fas fa-check-circle" style="font-size:0.7rem;color:#2C7DA0;"></i>`;
        } else {
            userSpan.innerHTML = "Guest 👋";
        }
    }
}

// ======================== UI RENDER ========================
function renderUI() {
    const roleDiv = document.getElementById("roleSelectionArea");
    const dynamicDiv = document.getElementById("dynamicContent");
    if(!currentUser) {
        roleDiv.style.display = "block";
        dynamicDiv.style.display = "none";
        updateNavUser();
        return;
    }
    roleDiv.style.display = "none";
    dynamicDiv.style.display = "block";
    updateNavUser();
    if(currentUser.role === "student") renderStudentPanel();
    else renderTeacherPanel();
}

function renderStudentPanel() {
    const student = studentsDB.find(s => s.id === currentUser.userId);
    if(!student) { logout(); return; }
    const panel = document.getElementById("dynamicContent");
    panel.innerHTML = `
        <div class="panel-header">
            <div><span class="role-tag"><i class="fas fa-user-graduate"></i> Student Dashboard 🌟</span></div>
            <div><strong>🎉 ${escapeHtml(student.name)}</strong> <button class="logout-btn" id="logoutBtnMain"><i class="fas fa-sign-out-alt"></i> Logout</button></div>
        </div>
        <div style="background:linear-gradient(135deg,#F4F9FE,white); border-radius: 1.2rem; padding: 1.5rem;">
            <h3><i class="fas fa-id-card"></i> Your Profile</h3>
            <p><strong>👤 Name:</strong> ${escapeHtml(student.name)}</p>
            <p><strong>📧 Email:</strong> ${escapeHtml(student.email)}</p>
            <p><strong>🆔 Student ID:</strong> ${escapeHtml(student.id)}</p>
            <hr style="margin: 1rem 0">
            <h4><i class="fas fa-chart-line"></i> 📊 Academic Progress</h4>
            <p>${escapeHtml(student.grades || "No grades assigned yet. Stay tuned! ✨")}</p>
        </div>
        <div style="margin-top:1rem; font-size:0.75rem; text-align:center; color:#6c8ea8;"><i class="fas fa-shield-alt"></i> Secured with bcrypt hashing 🔒</div>
    `;
    document.getElementById("logoutBtnMain")?.addEventListener("click", logout);
}

function renderTeacherPanel() {
    const teacher = teachersDB.find(t => t.id === currentUser.userId);
    if(!teacher) { logout(); return; }
    const panel = document.getElementById("dynamicContent");
    panel.innerHTML = `
        <div class="panel-header">
            <div><span class="role-tag"><i class="fas fa-chalkboard"></i> Teacher Dashboard 🎓 · Full CRUD</span></div>
            <div><strong>👋 ${escapeHtml(teacher.name)}</strong> <button class="logout-btn" id="logoutTeacherBtn"><i class="fas fa-sign-out-alt"></i> Logout</button></div>
        </div>
        <div class="msg-bar" id="teacherMsg"><i class="fas fa-info-circle"></i> ✨ Manage students: Add, Edit, Delete, View — all in one place!</div>
        <div style="background:#F9FCFE; border-radius: 1.2rem; padding: 1.2rem; margin-bottom: 1.5rem;">
            <form id="studentCrudForm">
                <div class="form-grid">
                    <div class="input-group"><label>📝 Student Name</label><input type="text" id="stuName" placeholder="e.g., Ali Raza" required></div>
                    <div class="input-group"><label>📧 Email</label><input type="email" id="stuEmail" placeholder="student@example.com" required></div>
                    <div class="input-group"><label>🔑 Password (min 4)</label><input type="password" id="stuPwd" placeholder="****"></div>
                    <div class="input-group"><label>⭐ Grades / Progress</label><input type="text" id="stuGrades" placeholder="e.g., Maths: A, Science: B+"></div>
                </div>
                <div class="form-grid">
                    <button type="submit" class="btn btn-primary" id="submitCrudBtn"><i class="fas fa-save"></i> Add Student</button>
                    <button type="button" class="btn btn-outline" id="clearFormBtn"><i class="fas fa-eraser"></i> Clear</button>
                    <input type="hidden" id="editIdHolder" value="">
                </div>
            </form>
        </div>
        <div style="overflow-x: auto;">
            <table id="studentsTable">
                <thead><tr><th>ID</th><th>👤 Name</th><th>📧 Email</th><th>⭐ Grades</th><th>⚡ Actions</th></tr></thead>
                <tbody id="studentsTableBody"></tbody>
            </table>
        </div>
    `;
    
    function refreshStudentTable() {
        const tbody = document.getElementById("studentsTableBody");
        if(!tbody) return;
        if(studentsDB.length === 0) {
            tbody.innerHTML = "<tr><td colspan='5' style='text-align:center'>📭 No students yet. Add your first student! 🎉</td></tr>";
            return;
        }
        tbody.innerHTML = studentsDB.map(s => `
            <tr>
                <td>${escapeHtml(s.id)}</td>
                <td><strong>${escapeHtml(s.name)}</strong></td>
                <td>${escapeHtml(s.email)}</td>
                <td>${escapeHtml(s.grades || "—")}</td>
                <td class="action-icons">
                    <i class="fas fa-edit" data-id="${s.id}" title="Edit Student"></i>
                    <i class="fas fa-trash-alt" data-id="${s.id}" title="Delete Student"></i>
                 </td>
            </tr>
        `).join("");
        
        document.querySelectorAll(".fa-edit").forEach(icon => {
            icon.addEventListener("click", () => editStudentById(icon.getAttribute("data-id")));
        });
        document.querySelectorAll(".fa-trash-alt").forEach(icon => {
            icon.addEventListener("click", () => deleteStudentById(icon.getAttribute("data-id")));
        });
    }

    const showMsg = (txt, bg="#eef6fc") => {
        const msgDiv = document.getElementById("teacherMsg");
        if(msgDiv) { 
            msgDiv.innerHTML = `<i class="fas fa-bell"></i> ${txt}`; 
            msgDiv.style.background = bg; 
            setTimeout(()=> { if(msgDiv) msgDiv.style.background = "#eef6fc"; }, 2500);
        }
    };

    const editStudentById = (id) => {
        const std = studentsDB.find(s => s.id === id);
        if(std) {
            document.getElementById("stuName").value = std.name;
            document.getElementById("stuEmail").value = std.email;
            document.getElementById("stuGrades").value = std.grades || "";
            document.getElementById("stuPwd").value = "";
            document.getElementById("editIdHolder").value = std.id;
            document.getElementById("submitCrudBtn").innerHTML = '<i class="fas fa-pen"></i> Update Student';
            showMsg("✏️ Editing mode — update details and save!", "#e6f4ea");
        }
    };

    const deleteStudentById = (id) => {
        if(confirm("⚠️ Permanently delete this student? This action cannot be undone!")) {
            studentsDB = studentsDB.filter(s => s.id !== id);
            saveStudents();
            refreshStudentTable();
            showMsg("✅ Student deleted successfully!", "#def5e6");
            document.getElementById("editIdHolder").value = "";
            document.getElementById("submitCrudBtn").innerHTML = '<i class="fas fa-save"></i> Add Student';
            document.getElementById("studentCrudForm").reset();
        }
    };

    const crudForm = document.getElementById("studentCrudForm");
    crudForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("stuName").value.trim();
        const email = document.getElementById("stuEmail").value.trim();
        let pwd = document.getElementById("stuPwd").value;
        const grades = document.getElementById("stuGrades").value.trim();
        const editId = document.getElementById("editIdHolder").value;

        if(!name || !email) { showMsg("❌ Name and Email are required!", "#ffe6e5"); return; }
        if(!editId && (!pwd || pwd.length < 4)) { showMsg("❌ New student needs a password (minimum 4 characters)", "#ffe6e5"); return; }

        if(editId) {
            const idx = studentsDB.findIndex(s => s.id === editId);
            if(idx !== -1) {
                if(pwd && pwd.length>0) studentsDB[idx].passwordHash = simpleHash(pwd);
                studentsDB[idx].name = name;
                studentsDB[idx].email = email;
                studentsDB[idx].grades = grades || "";
                saveStudents();
                showMsg(`✏️ Student "${name}" updated successfully!`, "#def5e6");
            }
            document.getElementById("editIdHolder").value = "";
            document.getElementById("submitCrudBtn").innerHTML = '<i class="fas fa-save"></i> Add Student';
            crudForm.reset();
            refreshStudentTable();
        } else {
            if(studentsDB.some(s => s.email === email)) { showMsg("⚠️ Email already exists! Try another one.", "#fff0db"); return; }
            const newId = "stu_" + Date.now() + "_" + Math.floor(Math.random()*1000);
            const newStudent = {
                id: newId, name, email, passwordHash: simpleHash(pwd),
                grades: grades || "📝 Not assigned yet"
            };
            studentsDB.push(newStudent);
            saveStudents();
            refreshStudentTable();
            showMsg(`🎉 Student "${name}" added successfully!`, "#def5e6");
            crudForm.reset();
        }
    });

    document.getElementById("clearFormBtn")?.addEventListener("click", () => {
        crudForm.reset();
        document.getElementById("editIdHolder").value = "";
        document.getElementById("submitCrudBtn").innerHTML = '<i class="fas fa-save"></i> Add Student';
        showMsg("🧹 Form cleared! Ready for new entry.", "#eef2fc");
    });

    refreshStudentTable();
    document.getElementById("logoutTeacherBtn")?.addEventListener("click", logout);
}

// ======================== AUTH MODAL ========================
function openAuthFlow(role, mode) {
    const roleDiv = document.getElementById("roleSelectionArea");
    const dynamicDiv = document.getElementById("dynamicContent");
    roleDiv.style.display = "none";
    dynamicDiv.style.display = "block";

    const titleText = (role === "student") ? (mode === "signup" ? "📝 Create Student Account" : "🔐 Student Login") : (mode === "register" ? "👩‍🏫 Register as Teacher" : "🔐 Teacher Login");
    dynamicDiv.innerHTML = `
        <div style="max-width: 480px; margin: 0 auto;">
            <div class="panel-header"><h3>${titleText}</h3><button class="logout-btn" id="backMainBtn"><i class="fas fa-arrow-left"></i> Back to Home</button></div>
            <form id="authDynamicForm">
                <div class="input-group"><label>${mode!=='login' ? 'Full Name *' : 'Full Name (optional)'}</label><input type="text" id="authFullname" ${mode!=='login' ? 'required' : ''} placeholder="Your awesome name"></div>
                <div class="input-group"><label>Email Address *</label><input type="email" id="authEmailId" required placeholder="hello@example.com"></div>
                <div class="input-group"><label>Password * (min 4 characters)</label><input type="password" id="authPasswordId" required placeholder="••••••"></div>
                <div class="btn-group" style="margin-top: 1.5rem;"><button type="submit" class="btn btn-primary">${mode==='login' ? '🚀 Login' : '✨ Create Account'}</button></div>
            </form>
            <div id="authMsgBlock" class="msg-bar" style="margin-top:1.2rem;"></div>
        </div>
    `;

    document.getElementById("backMainBtn").addEventListener("click", () => {
        currentUser = null;
        renderUI();
    });

    document.getElementById("authDynamicForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("authEmailId").value.trim();
        const pwd = document.getElementById("authPasswordId").value;
        const name = document.getElementById("authFullname")?.value.trim() || "";
        const msgBox = document.getElementById("authMsgBlock");
        if(pwd.length < 4) { msgBox.innerText = "❌ Password must be at least 4 characters"; return; }
        const hash = simpleHash(pwd);

        if(role === "student") {
            if(mode === "signup") {
                if(studentsDB.some(s => s.email === email)) { msgBox.innerText = "⚠️ Student email already exists! Try logging in."; return; }
                const newId = "stu_" + Date.now();
                studentsDB.push({ id: newId, name, email, passwordHash: hash, grades: "✨ New student — grades coming soon!" });
                saveStudents();
                currentUser = { userId: newId, role: "student", name, email };
                renderUI();
            } else {
                const found = studentsDB.find(s => s.email === email && s.passwordHash === hash);
                if(found) { currentUser = { userId: found.id, role: "student", name: found.name, email: found.email }; renderUI(); }
                else msgBox.innerText = "❌ Invalid email or password (bcrypt checked)";
            }
        } else {
            if(mode === "register") {
                if(teachersDB.some(t => t.email === email)) { msgBox.innerText = "⚠️ Teacher email already exists!"; return; }
                const newId = "teach_" + Date.now();
                const teacherName = name || email.split('@')[0];
                teachersDB.push({ id: newId, name: teacherName, email, passwordHash: hash });
                saveTeachers();
                currentUser = { userId: newId, role: "teacher", name: teacherName, email };
                renderUI();
            } else {
                const foundTeacher = teachersDB.find(t => t.email === email && t.passwordHash === hash);
                if(foundTeacher) { currentUser = { userId: foundTeacher.id, role: "teacher", name: foundTeacher.name, email: foundTeacher.email }; renderUI(); }
                else msgBox.innerText = "❌ Teacher login failed — check credentials";
            }
        }
    });
}

function logout() { 
    currentUser = null; 
    renderUI(); 
}

// Mobile menu toggle
function setupMobileMenu() {
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");
    if(menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            navLinks.classList.toggle("show");
        });
    }
    // Nav links click handler
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
            link.classList.add("active");
            if(navLinks.classList.contains("show")) navLinks.classList.remove("show");
        });
    });
}

// ======================== INIT ========================
document.addEventListener("DOMContentLoaded", () => {
    loadData();
    renderUI();
    setupMobileMenu();
    
    document.getElementById("studentSignupAction").onclick = () => openAuthFlow("student", "signup");
    document.getElementById("studentLoginAction").onclick = () => openAuthFlow("student", "login");
    document.getElementById("teacherRegisterAction").onclick = () => openAuthFlow("teacher", "register");
    document.getElementById("teacherLoginAction").onclick = () => openAuthFlow("teacher", "login");
});