const supabaseClient = window.supabase.createClient(
  "https://tpzjsjhkwtarywebngna.supabase.co",
  "sb_publishable_-v6FS3BFYn4_Q_stq0arhw_Y3A9YQ1O"
);/* =====================================================
   MEGA TALENT EXAM
   Student Management & Performance System
   ===================================================== */

/* =========================
   LOGIN
   ========================= */

async function login() {
    var id = document.getElementById("teacherId").value.trim();
    var password = document.getElementById("password").value.trim();
    var error = document.getElementById("loginError");

    error.innerHTML = "Checking login...";

    const { data, error: loginError } =
        await supabaseClient.auth.signInWithPassword({
            email: id,
            password: password
        });

    if (loginError) {
        error.innerHTML = "Invalid email or password.";
        return;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single(); 
console.log("PROFILE DATA:", profile);
console.log("PROFILE ERROR:", profileError);

    if (profileError || profile.role !== "teacher") {
        await supabaseClient.auth.signOut();
        error.innerHTML = "Teacher account not authorised.";
        return;
    }

    document.getElementById("loginPage").style.display = "none";
    document.getElementById("dashboard").style.display = "block";
    error.innerHTML = "";
}

function logout() {

    document.getElementById("dashboard").style.display = "none";
    document.getElementById("loginPage").style.display = "block";

    document.getElementById("teacherId").value = "";
    document.getElementById("password").value = "";

    hideAllSections();
}

async function studentLogin() {

    const email = document.getElementById("studentEmail").value.trim();
    const password = document.getElementById("studentPassword").value;
    const errorBox = document.getElementById("studentLoginError");

    errorBox.innerHTML = "Checking login...";

    const { data, error } =
        await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

    if (error) {
        errorBox.innerHTML = "Invalid email or password.";
        return;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single();

    if (profileError || profile.role !== "student") {
        await supabaseClient.auth.signOut();
        errorBox.innerHTML = "Student account not authorised.";
        return;
    }

    const { data: student, error: studentError } =
        await supabaseClient
            .from("students")
            .select("*")
            .eq("auth_user_id", data.user.id)
            .single();

    if (studentError || !student) {
        await supabaseClient.auth.signOut();
        errorBox.innerHTML = "Student profile not linked.";
        return;
    }

    window.currentLoggedInStudent = student;

    errorBox.innerHTML = "Login successful!";
document.getElementById("studentLoginPage").style.display = "none";
document.getElementById("studentDashboard").style.display = "block";
await loadStudentDashboard(); }
/* =========================
   DATABASE
   ========================= */

var students = JSON.parse(
    localStorage.getItem("megaTalentStudents")
) || {};

/* =========================
   INITIAL STUDENTS
   ========================= */

function createInitialStudents() {

    if (Object.keys(students).length > 0) {
        return;
    }

    students["200010"] = createStudent(
        "200010",
        "ST001",
        "",
        "Avinash Kadali",
        "Class 3"
    );

    students["302421"] = createStudent(
        "302421",
        "ST002",
        "",
        "Vaneesha Kadali",
        "Class 3"
    );

    students["100012"] = createStudent(
        "100012",
        "ST003",
        "",
        "Bhavani Narina",
        "Class 3"
    );

    students["398079"] = createStudent(
        "398079",
        "ST004",
        "",
        "Divya H.C.",
        "Class 3"
    );

    students["203298"] = createStudent(
        "203298",
        "ST005",
        "",
        "Satish Ch",
        "Class 3"
    );

    saveDatabase();
}

function createStudent(
    suc,
    studentID,
    hallTicket,
    name,
    studentClass
) {

    return {

        suc: suc,

        studentID: studentID,

        hallTicket: hallTicket,

        name: name,

        studentClass: studentClass,

        photo: "",

        attendance: {},

        academicExams: [],

        competitiveExams: []

    };
}

createInitialStudents();

function saveDatabase() {

    localStorage.setItem(
        "megaTalentStudents",
        JSON.stringify(students)
    );
}

/* =========================
   SEARCH STUDENT
   ========================= */

var currentStudentSUC = "";

function searchStudent() {

    var suc = document.getElementById("sucSearch").value.trim();

    if (suc === "") {

        alert("Please enter Student SUC.");
        return;

    }

    if (!students[suc]) {

        alert(
            "Student not found.\n\n" +
            "Use '+ ADD STUDENT' to create a new student."
        );

        return;

    }

    currentStudentSUC = suc;

    showStudentProfile();

}

/* =========================
   STUDENT PROFILE
   ========================= */


async function showStudentProfile() {

    var student = students[currentStudentSUC];
    var profile = document.getElementById("studentProfile");

    var photoHTML = '<div class="student-photo">No Photo</div>';

    if (student.photo_path) {
        const { data, error } = await supabaseClient.storage
            .from("student-photos")
            .createSignedUrl(student.photo_path, 3600);

        if (!error && data) {
            photoHTML = '<img src="' + data.signedUrl +
                '" class="student-photo">';
        }
    } else if (student.photo) {
        photoHTML = '<img src="' + student.photo +
            '" class="student-photo">';
    }

    profile.innerHTML =
        '<div class="student-card">' +
            '<div class="student-header">' +
                photoHTML +
                '<div class="student-details">' +
                    '<h2>' + escapeHTML(student.name) + '</h2>' +
                    '<p><b>SUC:</b> ' + escapeHTML(student.suc) + '</p>' +
                    '<p><b>Student ID:</b> ' + escapeHTML(student.studentID) + '</p>' +
                    '<p><b>Hall Ticket:</b> ' + escapeHTML(student.hallTicket || "-") + '</p>' +
                    '<p><b>Class:</b> ' + escapeHTML(student.studentClass) + '</p>' +
                '</div>' +
            '</div>' +
            '<button onclick="showUpdateStudent()">UPDATE STUDENT INFORMATION</button>' +
            '<button onclick="showAttendance()">ATTENDANCE</button>' +
            '<button onclick="showAcademicExams()">ACADEMIC EXAMS</button>' +
            '<button onclick="showCompetitiveExams()">COMPETITIVE EXAMS</button>' +
            '<button onclick="showProgressReport()">GIVE PROGRESS UNTIL NOW</button>' +
        '</div>';
}


/* =========================
   ADD STUDENT
   ========================= */

function showAddStudent() {

    hideAllSections();

    document.getElementById("studentForm")
        .classList.remove("hidden");

    clearStudentForm();

}

function showUpdateStudent() {

    hideAllSections();

    var student = students[currentStudentSUC];

    document.getElementById("studentForm")
        .classList.remove("hidden");

    document.getElementById("studentSUC").value =
        student.suc;

    document.getElementById("studentID").value =
        student.studentID;

    document.getElementById("hallTicket").value =
        student.hallTicket;

    document.getElementById("studentName").value =
        student.name;

    document.getElementById("studentClass").value =
        student.studentClass;

    document.getElementById("photoPreview").src =
        student.photo || "";

}

function clearStudentForm() {

    document.getElementById("studentSUC").value = "";
    document.getElementById("studentID").value = "";
    document.getElementById("hallTicket").value = "";
    document.getElementById("studentName").value = "";
    document.getElementById("studentClass").value = "";

    document.getElementById("studentPhoto").value = "";

    document.getElementById("photoPreview").src = "";

}

function previewPhoto(event) {

    var file = event.target.files[0];

    if (!file) {
        return;
    }

    var reader = new FileReader();

    reader.onload = function(e) {

        document.getElementById(
            "photoPreview"
        ).src = e.target.result;

    };

    reader.readAsDataURL(file);
}

/* =========================
   SAVE STUDENT
   ========================= */

async function saveStudent() {
    var suc = document.getElementById("studentSUC").value.trim();
    var studentID = document.getElementById("studentID").value.trim();
    var hallTicket = document.getElementById("hallTicket").value.trim();
    var name = document.getElementById("studentName").value.trim();
    var studentClass = document.getElementById("studentClass").value.trim();

    if (!suc || !studentID || !name || !studentClass) {
        alert("Please enter SUC, Student ID, Name and Class.");
        return;
    }

    var oldStudent = students[suc];

    if (!oldStudent) {
        students[suc] = createStudent(
            suc, studentID, hallTicket, name, studentClass
        );
    } else {
        oldStudent.studentID = studentID;
        oldStudent.hallTicket = hallTicket;
        oldStudent.name = name;
        oldStudent.studentClass = studentClass;
    }

    var photo = document.getElementById("photoPreview").src;
    var photoPath = null;

    try {
        if (photo && photo.startsWith("data:image/")) {
            var blob = await (await fetch(photo)).blob();
            var extension = blob.type.split("/")[1] || "jpg";
            photoPath = suc + "/" + Date.now() + "." + extension;

            const { error: uploadError } =
                await supabaseClient.storage
                    .from("student-photos")
                    .upload(photoPath, blob, {
                        contentType: blob.type,
                        upsert: true
                    });

            if (uploadError) throw uploadError;
        }

        var record = {
            suc: suc,
            student_id: studentID,
            hall_ticket: hallTicket,
            name: name,
            student_class: studentClass
        };

        if (photoPath) record.photo_path = photoPath;

        const { error } = await supabaseClient
            .from("students")
            .upsert(record, { onConflict: "suc" });

        if (error) throw error;

        currentStudentSUC = suc;
        saveDatabase();

        alert("Student saved successfully in Supabase!");
        showStudentProfile();

    } catch (err) {
        console.error("STUDENT SAVE ERROR:", err);
        alert("Save failed: " + err.message);
    }
}

window.saveStudent = saveStudent;

/* =========================
   ATTENDANCE
   ========================= */

var months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
];

function showAttendance() {

    hideAllSections();

    document.getElementById("attendanceSection")
        .classList.remove("hidden");

    buildAttendanceTable();

}

function buildAttendanceTable() {

    var student = students[currentStudentSUC];

    var html =
        '<div class="table-container">' +

        '<table>' +

        '<tr>' +

        '<th>Month</th>' +
        '<th>Working Days</th>' +
        '<th>Present</th>' +
        '<th>Absent</th>' +
        '<th>Attendance %</th>' +

        '</tr>';

    months.forEach(function(month) {

        var data =
            student.attendance[month] || {

                working: "",
                present: "",
                absent: ""

            };

        html +=

            '<tr>' +

            '<td><b>' +
            month +
            '</b></td>' +

            '<td>' +
            '<input class="attendance-input" ' +
            'type="number" min="0" ' +
            'id="working_' + month + '" ' +
            'value="' + data.working + '">' +
            '</td>' +

            '<td>' +
            '<input class="attendance-input" ' +
            'type="number" min="0" ' +
            'id="present_' + month + '" ' +
            'value="' + data.present + '">' +
            '</td>' +

            '<td>' +
            '<input class="attendance-input" ' +
            'type="number" min="0" ' +
            'id="absent_' + month + '" ' +
            'value="' + data.absent + '">' +
            '</td>' +

            '<td id="percent_' + month + '">' +
            calculateAttendance(
                data.working,
                data.present
            ) +
            '</td>' +

            '</tr>';

    });

    html +=

        '</table>' +

        '</div>';

    document.getElementById(
        "attendanceTable"
    ).innerHTML = html;

}

function calculateAttendance(working, present) {

    working = Number(working);
    present = Number(present);

    if (!working || working <= 0) {

        return "-";

    }

    return ((present / working) * 100)
        .toFixed(2) + "%";

}


async function saveAttendance() {

    var student = students[currentStudentSUC];
    var records = [];

    months.forEach(function(month) {

        var working = document.getElementById("working_" + month).value;
        var present = document.getElementById("present_" + month).value;
        var absent = document.getElementById("absent_" + month).value;

        if (working !== "" || present !== "" || absent !== "") {

            student.attendance[month] = {
                working: working,
                present: present,
                absent: absent
            };

        }

    });

    saveDatabase();

    const { data: dbStudent, error: findError } =
        await supabaseClient
            .from("students")
            .select("id")
            .eq("suc", currentStudentSUC)
            .single();

    if (findError || !dbStudent) {
        alert("Student lookup failed: " + (findError?.message || "Not found"));
        return;
    }

    months.forEach(function(month) {

        var a = student.attendance[month];

        if (a) {
            records.push({
                student_id: dbStudent.id,
                month: month,
                working_days: Number(a.working || 0),
                present: Number(a.present || 0),
                absent: Number(a.absent || 0)
            });
        }

    });

    if (records.length > 0) {

        const { error } = await supabaseClient
            .from("attendance")
            .upsert(records, { onConflict: "student_id,month" });

        if (error) {
            alert("Supabase attendance error: " + error.message);
            return;
        }

    }

    alert("Attendance saved successfully!");

    buildAttendanceTable();
}

/* =========================
   ACADEMIC EXAMS
   ========================= */


async function addAcademicExam() {

    var name = document.getElementById("academicExamName").value.trim();
    var date = document.getElementById("academicExamDate").value;
    var english = Number(document.getElementById("academicEnglish").value) || 0;
    var maths = Number(document.getElementById("academicMaths").value) || 0;
    var sanskrit = Number(document.getElementById("academicSanskrit").value) || 0;
    var maximum = Number(document.getElementById("academicTotalMarks").value) || 0;
    var rank = document.getElementById("academicRank").value;

    if (name === "" || date === "" || maximum <= 0) {
        alert("Please enter Exam Name, Date and Maximum Total Marks.");
        return;
    }

    var total = english + maths + sanskrit;
    var percentage = (total / maximum) * 100;

    const { data: dbStudent, error: findError } =
        await supabaseClient
            .from("students")
            .select("id")
            .eq("suc", currentStudentSUC)
            .single();

    if (findError || !dbStudent) {
        alert("Student lookup failed: " + (findError?.message || "Student not found"));
        return;
    }

    const examRecord = {
        student_id: dbStudent.id,
        exam_type: "academic",
        exam_name: name,
        exam_date: date,
        english: english,
        maths: maths,
        sanskrit: sanskrit,
        science: 0,
        total_marks: total,
        maximum_marks: maximum,
        percentage: Number(percentage.toFixed(2)),
        exam_rank: rank || null
    };

    const { error } = await supabaseClient
        .from("results")
        .insert(examRecord);

    if (error) {
        alert("Academic result save failed: " + error.message);
        return;
    }

    students[currentStudentSUC].academicExams.push({
        name, date, english, maths, sanskrit,
        total, maximum,
        percentage: percentage.toFixed(2),
        rank
    });

    saveDatabase();
    clearAcademicForm();
    displayAcademicExams();

    alert("Academic exam saved successfully!");
}
/* =========================
   COMPETITIVE EXAMS
   ========================= */


async function addCompetitiveExam() {

    var name = document.getElementById("competitiveExamName").value.trim();
    var date = document.getElementById("competitiveExamDate").value;
    var english = Number(document.getElementById("competitiveEnglish").value) || 0;
    var maths = Number(document.getElementById("competitiveMaths").value) || 0;
    var science = Number(document.getElementById("competitiveScience").value) || 0;
    var maximum = Number(document.getElementById("competitiveTotalMarks").value) || 0;
    var rank = document.getElementById("competitiveRank").value;

    if (name === "" || date === "" || maximum <= 0) {
        alert("Please enter Exam Name, Date and Maximum Total Marks.");
        return;
    }

    var total = english + maths + science;
    var percentage = (total / maximum) * 100;

    const { data: dbStudent, error: findError } =
        await supabaseClient
            .from("students")
            .select("id")
            .eq("suc", currentStudentSUC)
            .single();

    if (findError || !dbStudent) {
        alert("Student lookup failed: " + (findError?.message || "Student not found"));
        return;
    }

    const examRecord = {
        student_id: dbStudent.id,
        exam_type: "competitive",
        exam_name: name,
        exam_date: date,
        english: english,
        maths: maths,
        sanskrit: 0,
        science: science,
        total_marks: total,
        maximum_marks: maximum,
        percentage: Number(percentage.toFixed(2)),
        exam_rank: rank || null
    };

    const { error } = await supabaseClient
        .from("results")
        .insert(examRecord);

    if (error) {
        alert("Competitive result save failed: " + error.message);
        return;
    }

    students[currentStudentSUC].competitiveExams.push({
        name, date, english, maths, science,
        total, maximum,
        percentage: percentage.toFixed(2),
        rank
    });

    saveDatabase();
    clearCompetitiveForm();
    displayCompetitiveExams();

    alert("Competitive exam saved successfully!");
}

/* =========================
   PROGRESS REPORT
   ========================= */

function showProgressReport() {

    hideAllSections();

    document.getElementById(
        "progressSection"
    ).classList.remove("hidden");

    buildProgressReport();

}

function buildProgressReport() {

    var student =
        students[currentStudentSUC];

    var photo =
        student.photo !== ""
        ? '<img src="' +
          student.photo +
          '" class="progress-photo">'
        : '<div class="progress-photo">' +
          'No Photo' +
          '</div>';

    var html =

        '<div class="progress-report">' +

        '<div class="progress-title">' +
        'MEGA TALENT EXAM PROGRESS' +
        '</div>' +

        '<div class="progress-student">' +

        '<img src="logo.png" class="progress-logo">' +

        photo +

        '<div class="progress-info">' +

        '<h3>' +
        escapeHTML(student.name) +
        '</h3>' +

        '<p><b>SUC:</b> ' +
        escapeHTML(student.suc) +
        '</p>' +

        '<p><b>Student ID:</b> ' +
        escapeHTML(student.studentID) +
        '</p>' +

        '<p><b>Hall Ticket:</b> ' +
        escapeHTML(student.hallTicket || "-") +
        '</p>' +

        '<p><b>Class:</b> ' +
        escapeHTML(student.studentClass) +
        '</p>' +

        '</div>' +

        '</div>';

        photo +

        '<div class="progress-info">' +

        '<h3>' +
        escapeHTML(student.name) +
        '</h3>' +

        '<p><b>SUC:</b> ' +
        escapeHTML(student.suc) +
        '</p>' +

        '<p><b>Student ID:</b> ' +
        escapeHTML(student.studentID) +
        '</p>' +

        '<p><b>Hall Ticket:</b> ' +
        escapeHTML(student.hallTicket || "-") +
        '</p>' +

        '<p><b>Class:</b> ' +
        escapeHTML(student.studentClass) +
        '</p>' +

        '</div>' +

        '</div>';

    /* ATTENDANCE */

    var attendanceMonths = [];

    months.forEach(function(month) {

        if (student.attendance[month]) {

            var a =
                student.attendance[month];

            if (
                a.working !== "" ||
                a.present !== "" ||
                a.absent !== ""
            ) {

                attendanceMonths.push({
                    month: month,
                    data: a
                });

            }

        }

    });

    if (attendanceMonths.length > 0) {

        html +=

            '<h3 class="progress-section-title">' +
            'ATTENDANCE' +
            '</h3>' +

            '<div class="table-container">' +

            '<table>' +

            '<tr>' +
            '<th>Month</th>';

        attendanceMonths.forEach(function(item) {

            html +=
                '<th>' +
                item.month +
                '</th>';

        });

        html += '</tr>';

        html +=
            '<tr>' +
            '<td><b>Working Days</b></td>';

        attendanceMonths.forEach(function(item) {

            html +=
                '<td>' +
                item.data.working +
                '</td>';

        });

        html += '</tr>';

        html +=
            '<tr>' +
            '<td><b>Present</b></td>';

        attendanceMonths.forEach(function(item) {

            html +=
                '<td>' +
                item.data.present +
                '</td>';

        });

        html += '</tr>';

        html +=
            '<tr>' +
            '<td><b>Absent</b></td>';

        attendanceMonths.forEach(function(item) {

            html +=
                '<td>' +
                item.data.absent +
                '</td>';

        });

        html += '</tr>';

        html +=
            '<tr>' +
            '<td><b>Attendance %</b></td>';

        attendanceMonths.forEach(function(item) {

            html +=
                '<td>' +
                calculateAttendance(
                    item.data.working,
                    item.data.present
                ) +
                '</td>';

        });

        html +=
            '</tr>' +
            '</table>' +
            '</div>';

    }

    /* COMPETITIVE */

    if (student.competitiveExams.length > 0) {

        html +=

            '<h3 class="progress-section-title">' +
            'COMPETITIVE EXAMINATION PERFORMANCE' +
            '</h3>' +

            '<div class="table-container">' +

            '<table>' +

            '<tr>' +

            '<th>S.No.</th>' +
            '<th>Exam Name</th>' +
            '<th>Date</th>' +
            '<th>English</th>' +
            '<th>Maths</th>' +
            '<th>Science</th>' +
            '<th>Total</th>' +
            '<th>Percentage</th>' +
            '<th>Rank</th>' +

            '</tr>';

        student.competitiveExams
            .forEach(function(exam, index) {

            html +=

                '<tr>' +

                '<td>' +
                (index + 1) +
                '</td>' +

                '<td>' +
                escapeHTML(exam.name) +
                '</td>' +

                '<td>' +
                formatDate(exam.date) +
                '</td>' +

                '<td>' +
                exam.english +
                '</td>' +

                '<td>' +
                exam.maths +
                '</td>' +

                '<td>' +
                exam.science +
                '</td>' +

                '<td>' +
                exam.total +
                ' / ' +
                exam.maximum +
                '</td>' +

                '<td>' +
                exam.percentage +
                '%' +
                '</td>' +

                '<td>' +
                escapeHTML(exam.rank || "-") +
                '</td>' +

                '</tr>';

        });

        html +=
            '</table></div>';

    }

    /* ACADEMIC */

    if (student.academicExams.length > 0) {

        html +=

            '<h3 class="progress-section-title">' +
            'ACADEMIC EXAMINATION PERFORMANCE' +
            '</h3>' +

            '<div class="table-container">' +

            '<table>' +

            '<tr>' +

            '<th>S.No.</th>' +
            '<th>Exam Name</th>' +
            '<th>Date</th>' +
            '<th>English</th>' +
            '<th>Maths</th>' +
            '<th>Sanskrit</th>' +
            '<th>Total</th>' +
            '<th>Percentage</th>' +
            '<th>Rank</th>' +

            '</tr>';

        student.academicExams
            .forEach(function(exam, index) {

            html +=

                '<tr>' +

                '<td>' +
                (index + 1) +
                '</td>' +

                '<td>' +
                escapeHTML(exam.name) +
                '</td>' +

                '<td>' +
                formatDate(exam.date) +
                '</td>' +

                '<td>' +
                exam.english +
                '</td>' +

                '<td>' +
                exam.maths +
                '</td>' +

                '<td>' +
                exam.sanskrit +
                '</td>' +

                '<td>' +
                exam.total +
                ' / ' +
                exam.maximum +
                '</td>' +

                '<td>' +
                exam.percentage +
                '%' +
                '</td>' +

                '<td>' +
                escapeHTML(exam.rank || "-") +
                '</td>' +

                '</tr>';

        });

        html +=
            '</table></div>';

    }

    /* SIGNATURES */

    html +=

        '<div class="signatures">' +

        '<div class="signature-box">' +
        '<div class="signature-line"></div>' +
        '<b>Parent Signature</b>' +
        '</div>' +

        '<div class="signature-box">' +
        '<div class="signature-line"></div>' +
        '<b>Establisher Signature</b>' +
        '</div>' +

        '</div>' +

        '</div>';

    document.getElementById(
        "progressReport"
    ).innerHTML = html;

}

/* =========================
   PDF / PRINT
   ========================= */

function downloadProgressPDF() {

    if (!currentStudentSUC) {

        alert("Please select a student first.");
        return;

    }

    window.print();

}

/* =========================
   UTILITIES
   ========================= */

function hideAllSections() {

    document.getElementById("studentForm")
        .classList.add("hidden");

    document.getElementById("attendanceSection")
        .classList.add("hidden");

    document.getElementById("academicSection")
        .classList.add("hidden");

    document.getElementById("competitiveSection")
        .classList.add("hidden");

    document.getElementById("progressSection")
        .classList.add("hidden");

}

function cancelStudentForm() {

    document.getElementById("studentForm")
        .classList.add("hidden");

}

function formatDate(date) {

    if (!date) {
        return "-";
    }

    var parts = date.split("-");

    if (parts.length !== 3) {
        return date;
    }

    return parts[2] + "-" +
           parts[1] + "-" +
           parts[0];

}

function escapeHTML(text) {

    if (text === null || text === undefined) {
        return "";
    }

    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

} 
window.login = login;

async function loadStudentDashboard() {

    const student = window.currentLoggedInStudent;

    if (!student) return;

    const profileView = document.getElementById("studentProfileView");
    const attendanceView = document.getElementById("studentAttendanceView");
    const academicView = document.getElementById("studentAcademicView");
    const competitiveView = document.getElementById("studentCompetitiveView");

    profileView.innerHTML =
        "<h3>" + escapeHTML(student.name) + "</h3>" +
        "<p>SUC: " + escapeHTML(student.suc) + "</p>" +
        "<p>Student ID: " + escapeHTML(student.student_id || "-") + "</p>" +
        "<p>Class: " + escapeHTML(student.student_class || "-") + "</p>";

    if (student.photo_path) {
        const { data } = await supabaseClient.storage
            .from("student-photos")
            .createSignedUrl(student.photo_path, 3600);

        if (data) {
            profileView.innerHTML +=
                '<img src="' + data.signedUrl +
                '" class="student-photo">';
        }
    }

    const { data: attendance, error: attendanceError } =
        await supabaseClient
            .from("attendance")
            .select("*")
            .eq("student_id", student.id);

    attendanceView.innerHTML = attendanceError
        ? "Unable to load attendance."
        : (attendance || []).map(a =>
            "<p>" + escapeHTML(a.month) +
            ": Present " + a.present +
            " / " + a.working_days +
            "</p>"
        ).join("") || "No attendance records.";

    const { data: results, error: resultsError } =
        await supabaseClient
            .from("results")
            .select("*")
            .eq("student_id", student.id);

    if (resultsError) {
        academicView.innerHTML = "Unable to load results.";
        competitiveView.innerHTML = "Unable to load results.";
        return;
    }

    const exams = results || [];

    academicView.innerHTML = exams
        .filter(e => e.exam_type === "academic")
        .map(e =>
            "<p>" + escapeHTML(e.exam_name) +
            " — " + e.total_marks + "/" +
            e.maximum_marks + " (" +
            e.percentage + "%)</p>"
        ).join("") || "No academic results.";

    competitiveView.innerHTML = exams
        .filter(e => e.exam_type === "competitive")
        .map(e =>
            "<p>" + escapeHTML(e.exam_name) +
            " — " + e.total_marks + "/" +
            e.maximum_marks + " (" +
            e.percentage + "%)</p>"
        ).join("") || "No competitive results.";
}

function studentLogout() {
    supabaseClient.auth.signOut().then(() => {
        document.getElementById("studentDashboard").style.display = "none";
        document.getElementById("studentLoginPage").style.display = "block";
        document.getElementById("studentEmail").value = "";
        document.getElementById("studentPassword").value = "";
        window.currentLoggedInStudent = null;
    });
}
