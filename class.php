<?php
// class_planner.php
session_start();
require_once 'config.php';

// Define constants
const CLASS_PLANNER_LOCATION = "Location: class.php";

// Check if user is logged in
if (!isset($_SESSION['ufvID'])) {
    header("Location: login.php");
    exit();
}

$ufvID = $_SESSION['ufvID'];

// Check if the classes table exists, if not create it
$check_table_query = "SHOW TABLES LIKE 'classes'";
$table_result = $conn->query($check_table_query);

if ($table_result->num_rows == 0) {
    // Table doesn't exist, create it
    $create_table_query = "CREATE TABLE classes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ufvID VARCHAR(20) NOT NULL,
        course_code VARCHAR(20) NOT NULL,
        course_name VARCHAR(100) NOT NULL,
        instructor VARCHAR(100),
        schedule VARCHAR(200),
        location VARCHAR(100),
        start_date DATE,
        end_date DATE,
        credits DECIMAL(3,1),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )";
    
    if (!$conn->query($create_table_query)) {
        die("Error creating classes table: " . $conn->error);
    }
    
    // Create assignments table
    $create_assignments_table = "CREATE TABLE assignments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        class_id INT NOT NULL,
        title VARCHAR(100) NOT NULL,
        description TEXT,
        due_date DATETIME NOT NULL,
        status ENUM('Not Started', 'In Progress', 'Completed') DEFAULT 'Not Started',
        priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
    )";
    
    if (!$conn->query($create_assignments_table)) {
        die("Error creating assignments table: " . $conn->error);
    }
}

// Fetch user profile data
$profile_query = $conn->prepare("SELECT * FROM profiles WHERE ufvID = ?");
$profile_query->bind_param("s", $ufvID);
$profile_query->execute();
$profile_result = $profile_query->get_result();
$profile = $profile_result->fetch_assoc();

// Process form submission for adding a new class
if ($_SERVER['REQUEST_METHOD'] == 'POST' && isset($_POST['action'])) {
    // Add Class
    if ($_POST['action'] == 'add_class') {
        $course_code = trim($_POST['course_code']);
        $course_name = trim($_POST['course_name']);
        $instructor = trim($_POST['instructor']);
        $schedule = trim($_POST['schedule']);
        $location = trim($_POST['location']);
        $start_date = $_POST['start_date'] ? $_POST['start_date'] : NULL;
        $end_date = $_POST['end_date'] ? $_POST['end_date'] : NULL;
        $credits = floatval($_POST['credits']);
        $notes = trim($_POST['notes']);
        
        $add_class_query = $conn->prepare("INSERT INTO classes 
            (ufvID, course_code, course_name, instructor, schedule, location, start_date, end_date, credits, notes) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        
        $add_class_query->bind_param("ssssssssds", $ufvID, $course_code, $course_name, $instructor, $schedule, 
                                   $location, $start_date, $end_date, $credits, $notes);
        
        if (!$add_class_query->execute()) {
            header(CLASS_PLANNER_LOCATION);
        } else {
            $class_success = "Class added successfully!";
            header(CLASS_PLANNER_LOCATION);
            exit();
        }
    }
    
    // Add Assignment
    if ($_POST['action'] == 'add_assignment') {
        $class_id = intval($_POST['class_id']);
        $title = trim($_POST['title']);
        $description = trim($_POST['description']);
        $due_date = $_POST['due_date'];
        $priority = $_POST['priority'];
        
        $add_assignment_query = $conn->prepare("INSERT INTO assignments 
            (class_id, title, description, due_date, priority) 
            VALUES (?, ?, ?, ?, ?)");
        
        $add_assignment_query->bind_param("issss", $class_id, $title, $description, $due_date, $priority);
        
        if (!$add_assignment_query->execute()) {
            $assignment_error = "Failed to add assignment: " . $add_assignment_query->error;
        } else {
            $assignment_success = "Assignment added successfully!";
            header("Location: class.php");
            exit();
        }
    }
    
    // Update Assignment Status
    if ($_POST['action'] == 'update_assignment') {
        $assignment_id = intval($_POST['assignment_id']);
        $status = $_POST['status'];
        
        $update_query = $conn->prepare("UPDATE assignments SET status = ? WHERE id = ? AND class_id IN (SELECT id FROM classes WHERE ufvID = ?)");
        $update_query->bind_param("sis", $status, $assignment_id, $ufvID);
        
        if (!$update_query->execute()) {
            $status_error = "Failed to update status: " . $update_query->error;
        } else {
            header("Location: class.php");
            exit();
        }
    }
    
    // Delete Class
    if ($_POST['action'] == 'delete_class') {
        $class_id = intval($_POST['class_id']);
        
        $delete_query = $conn->prepare("DELETE FROM classes WHERE id = ? AND ufvID = ?");
        $delete_query->bind_param("is", $class_id, $ufvID);
        
        if (!$delete_query->execute()) {
            $delete_error = "Failed to delete class: " . $delete_query->error;
        } else {
            header("Location: class.php");
            exit();
        }
    }
    
    // Delete Assignment
    if ($_POST['action'] == 'delete_assignment') {
        $assignment_id = intval($_POST['assignment_id']);
        
        $delete_query = $conn->prepare("DELETE FROM assignments WHERE id = ? AND class_id IN (SELECT id FROM classes WHERE ufvID = ?)");
        $delete_query->bind_param("is", $assignment_id, $ufvID);
        
        if (!$delete_query->execute()) {
            $delete_error = "Failed to delete assignment: " . $delete_query->error;
        } else {
            header("Location: class.php");
            exit();
        }
    }
}

// Fetch all classes for the current user
$classes_query = $conn->prepare("SELECT * FROM classes WHERE ufvID = ? ORDER BY course_code");
$classes_query->bind_param("s", $ufvID);
$classes_query->execute();
$classes_result = $classes_query->get_result();

// Get upcoming assignments (due within the next 7 days)
$upcoming_query = $conn->prepare("
    SELECT a.*, c.course_code, c.course_name
    FROM assignments a
    JOIN classes c ON a.class_id = c.id
    WHERE c.ufvID = ? AND a.due_date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 7 DAY)
    ORDER BY a.due_date ASC
");
$upcoming_query->bind_param("s", $ufvID);
$upcoming_query->execute();
$upcoming_result = $upcoming_query->get_result();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>UFV Class Planner</title>
    <style>
        /* Global Styles */
body {
    font-family: 'Poppins', 'Helvetica Neue', Arial, sans-serif;
    margin: 0;
    padding: 0;
    background-color: #f9f9f9;
    color: #333;
    line-height: 1.6;
    transition: background-color 0.3s ease;
}

/* UFV Theme Colors */
:root {
    --ufv-green: #006937;
    --ufv-light-green: #009a44;
    --ufv-gold: #ffc425;
    --ufv-blue: #00447c;
    --ufv-light-gray: #f2f2f2;
    --ufv-accent: #1da1f2;
    --shadow-sm: 0 2px 10px rgba(0,0,0,0.05);
    --shadow-md: 0 4px 20px rgba(0,0,0,0.1);
    --transition-standard: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Header Styles */
.header {
    background: linear-gradient(135deg, var(--ufv-green) 0%, #005a2f 100%);
    color: white;
    padding: 18px 30px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: var(--shadow-md);
    position: relative;
    z-index: 100;
}

.header h1 {
    margin: 0;
    font-size: 1.8rem;
    font-weight: 600;
    letter-spacing: 0.5px;
    transform: translateY(0);
    transition: var(--transition-standard);
}

.header h1:hover {
    transform: translateY(-2px);
    text-shadow: 0 3px 6px rgba(0,0,0,0.2);
}

.user-info {
    display: flex;
    align-items: center;
    transition: var(--transition-standard);
}

.user-info:hover {
    transform: scale(1.03);
}

.user-info img {
    width: 45px;
    height: 45px;
    border-radius: 50%;
    margin-right: 15px;
    background-color: #fff;
    border: 2px solid var(--ufv-gold);
    transition: var(--transition-standard);
    box-shadow: 0 0 0 rgba(255,196,37,0.4);
    animation: pulse 2s infinite;
}

@keyframes pulse {
    0% {
        box-shadow: 0 0 0 0 rgba(255,196,37,0.4);
    }
    70% {
        box-shadow: 0 0 0 10px rgba(255,196,37,0);
    }
    100% {
        box-shadow: 0 0 0 0 rgba(255,196,37,0);
    }
}

.user-name {
    font-weight: 500;
    letter-spacing: 0.3px;
}

.nav-links {
    padding: 12px 30px;
    background: linear-gradient(to right, var(--ufv-gold), #ffd458);
    display: flex;
    gap: 20px;
    position: sticky;
    top: 0;
    z-index: 90;
    box-shadow: var(--shadow-sm);
    transition: padding 0.3s ease;
}

.nav-links.scrolled {
    padding: 8px 30px;
}

.nav-links a {
    color: var(--ufv-blue);
    text-decoration: none;
    font-weight: 600;
    padding: 8px 15px;
    border-radius: 20px;
    transition: var(--transition-standard);
    position: relative;
    overflow: hidden;
}

.nav-links a::before {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 3px;
    background-color: var(--ufv-blue);
    transform: translateX(-100%);
    transition: var(--transition-standard);
}

.nav-links a:hover {
    background-color: rgba(255,255,255,0.3);
    transform: translateY(-2px);
}

.nav-links a:hover::before {
    transform: translateX(0);
}

/* Main Container */
.container {
    max-width: 1300px;
    margin: 25px auto;
    padding: 0 30px;
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 30px;
    animation: fadeIn 0.5s ease-out;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* Dashboard Section */
.dashboard {
    background-color: white;
    border-radius: 12px;
    box-shadow: var(--shadow-sm);
    padding: 25px;
    transition: var(--transition-standard);
}

.dashboard:hover {
    box-shadow: var(--shadow-md);
    transform: translateY(-5px);
}

.welcome-card {
    background: linear-gradient(to right, var(--ufv-light-gray), #ffffff);
    border-left: 5px solid var(--ufv-light-green);
    padding: 20px;
    margin-bottom: 25px;
    border-radius: 8px;
    transition: var(--transition-standard);
    animation: slideInLeft 0.5s ease-out;
}

@keyframes slideInLeft {
    from {
        opacity: 0;
        transform: translateX(-30px);
    }
    to {
        opacity: 1;
        transform: translateX(0);
    }
}

.welcome-card:hover {
    box-shadow: var(--shadow-sm);
    border-left-width: 8px;
}

.welcome-card h2 {
    margin-top: 0;
    color: var(--ufv-green);
    font-weight: 600;
}

.welcome-card p {
    margin-bottom: 0;
    line-height: 1.6;
}

.section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 3px solid var(--ufv-light-gray);
    padding-bottom: 12px;
    margin-bottom: 20px;
    transition: var(--transition-standard);
}

.section-header h2 {
    margin: 0;
    color: var(--ufv-blue);
    font-size: 1.4rem;
    font-weight: 600;
    position: relative;
    display: inline-block;
}

.section-header h2::after {
    content: '';
    position: absolute;
    bottom: -12px;
    left: 0;
    width: 0;
    height: 3px;
    background-color: var(--ufv-gold);
    transition: width 0.3s ease;
}

.section-header:hover h2::after {
    width: 100%;
}

/* Upcoming Assignments */
.upcoming-list {
    margin-bottom: 25px;
}

.assignment-item {
    background-color: var(--ufv-light-gray);
    padding: 15px 20px;
    margin-bottom: 12px;
    border-radius: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    transition: var(--transition-standard);
    transform: translateX(0);
    animation: fadeInUp 0.4s ease-out;
    animation-fill-mode: both;
}

@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.upcoming-list .assignment-item:nth-child(1) {
    animation-delay: 0.1s;
}

.upcoming-list .assignment-item:nth-child(2) {
    animation-delay: 0.2s;
}

.upcoming-list .assignment-item:nth-child(3) {
    animation-delay: 0.3s;
}

.assignment-item:hover {
    box-shadow: var(--shadow-sm);
    transform: translateX(5px);
    background-color: #fff;
    border-left: 3px solid var(--ufv-blue);
}

.assignment-info {
    flex-grow: 1;
}

.assignment-title {
    font-weight: 600;
    margin-bottom: 5px;
    color: #333;
    transition: var(--transition-standard);
}

.assignment-item:hover .assignment-title {
    color: var(--ufv-blue);
}

.assignment-course {
    font-size: 0.9rem;
    color: #666;
}

.assignment-date {
    color: var(--ufv-blue);
    font-weight: 500;
    font-size: 0.9rem;
    transition: var(--transition-standard);
}

.assignment-item:hover .assignment-date {
    color: var(--ufv-green);
}

.priority-label {
    font-size: 0.75rem;
    padding: 4px 10px;
    border-radius: 20px;
    margin-left: 8px;
    font-weight: 600;
    transition: var(--transition-standard);
}

.priority-high {
    background-color: #ff7675;
    color: white;
}

.priority-medium {
    background-color: #fdcb6e;
    color: #333;
}

.priority-low {
    background-color: #55efc4;
    color: #333;
}

.assignment-item:hover .priority-high {
    background-color: #e74c3c;
    box-shadow: 0 0 10px rgba(231, 76, 60, 0.3);
}

.assignment-item:hover .priority-medium {
    background-color: #f39c12;
    box-shadow: 0 0 10px rgba(243, 156, 18, 0.3);
}

.assignment-item:hover .priority-low {
    background-color: #27ae60;
    box-shadow: 0 0 10px rgba(39, 174, 96, 0.3);
}

/* Classes List */
.classes-container {
    background-color: white;
    border-radius: 12px;
    box-shadow: var(--shadow-sm);
    padding: 25px;
    transition: var(--transition-standard);
    animation: fadeIn 0.5s ease-out;
    animation-delay: 0.2s;
    animation-fill-mode: both;
}

.classes-container:hover {
    box-shadow: var(--shadow-md);
}

.class-card {
    background-color: white;
    border: none;
    border-radius: 10px;
    margin-bottom: 30px;
    overflow: hidden;
    box-shadow: var(--shadow-sm);
    transition: var(--transition-standard);
    animation: slideUp 0.6s ease-out;
    animation-fill-mode: both;
}

@keyframes slideUp {
    from {
        opacity: 0;
        transform: translateY(40px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.classes-container .class-card:nth-child(1) {
    animation-delay: 0.1s;
}

.classes-container .class-card:nth-child(2) {
    animation-delay: 0.2s;
}

.classes-container .class-card:nth-child(3) {
    animation-delay: 0.3s;
}

.class-card:hover {
    transform: translateY(-8px);
    box-shadow: var(--shadow-md);
}

.class-header {
    background: linear-gradient(135deg, var(--ufv-blue) 0%, #003763 100%);
    color: white;
    padding: 15px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    transition: var(--transition-standard);
}

.class-card:hover .class-header {
    padding-top: 18px;
    padding-bottom: 18px;
}

.class-title {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 600;
}

.class-code {
    font-weight: 600;
    margin-right: 10px;
    background-color: rgba(255, 255, 255, 0.2);
    padding: 3px 10px;
    border-radius: 15px;
    font-size: 0.9rem;
    transition: var(--transition-standard);
}

.class-card:hover .class-code {
    background-color: rgba(255, 255, 255, 0.3);
    transform: scale(1.05);
}

.class-content {
    padding: 20px;
}

.class-info {
    margin-bottom: 20px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 15px;
}

.info-item {
    margin-bottom: 10px;
    transition: var(--transition-standard);
    padding: 8px;
    border-radius: 8px;
}

.info-item:hover {
    background-color: var(--ufv-light-gray);
    transform: translateX(3px);
}

.info-label {
    font-weight: 600;
    color: #666;
    display: block;
    font-size: 0.85rem;
    margin-bottom: 3px;
}

.info-value {
    display: block;
    color: #333;
}

.class-assignments {
    border-top: 1px solid #eee;
    padding-top: 20px;
    transition: var(--transition-standard);
}

.assignments-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
}

.assignments-title {
    font-weight: 600;
    color: var(--ufv-green);
    margin: 0;
    position: relative;
    display: inline-block;
    padding-bottom: 3px;
}

.assignments-title::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 0;
    height: 2px;
    background-color: var(--ufv-green);
    transition: width 0.3s ease;
}

.class-assignments:hover .assignments-title::after {
    width: 100%;
}

.assignment-list {
    border: 1px solid #eee;
    border-radius: 8px;
    overflow: hidden;
}

.assignment-row {
    display: grid;
    grid-template-columns: 1fr 100px 100px 80px;
    padding: 12px 15px;
    border-bottom: 1px solid #eee;
    align-items: center;
    transition: var(--transition-standard);
}

.assignment-row:hover {
    background-color: rgba(0, 105, 55, 0.05) !important;
}

.assignment-row:last-child {
    border-bottom: none;
}

.assignment-row:nth-child(even) {
    background-color: var(--ufv-light-gray);
}

/* Forms */
.modal {
    display: none;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0,0,0,0.5);
    z-index: 1000;
    justify-content: center;
    align-items: center;
    animation: fadeIn 0.3s ease-out;
}

.modal-content {
    background-color: white;
    padding: 30px;
    border-radius: 12px;
    width: 100%;
    max-width: 550px;
    box-shadow: var(--shadow-md);
    transform: scale(0.9);
    opacity: 0;
    animation: scaleIn 0.4s ease-out forwards;
}

@keyframes scaleIn {
    from {
        transform: scale(0.9);
        opacity: 0;
    }
    to {
        transform: scale(1);
        opacity: 1;
    }
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    border-bottom: 2px solid #eee;
    padding-bottom: 15px;
}

.modal-header h3 {
    margin: 0;
    color: var(--ufv-blue);
    font-size: 1.4rem;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.3rem;
    cursor: pointer;
    color: #666;
    transition: var(--transition-standard);
    height: 35px;
    width: 35px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.close-btn:hover {
    background-color: var(--ufv-light-gray);
    color: #333;
}

.form-group {
    margin-bottom: 20px;
}

.form-group label {
    display: block;
    margin-bottom: 8px;
    font-weight: 500;
    color: #444;
}

.form-group input,
.form-group textarea,
.form-group select {
    width: 100%;
    padding: 12px 15px;
    border: 2px solid #ddd;
    border-radius: 8px;
    font-size: 1rem;
    transition: var(--transition-standard);
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
    border-color: var(--ufv-accent);
    box-shadow: 0 0 0 3px rgba(29, 161, 242, 0.25);
    outline: none;
}

.form-group textarea {
    min-height: 100px;
    resize: vertical;
}

.form-row {
    display: flex;
    gap: 20px;
    margin-bottom: 15px;
}

.form-row .form-group {
    flex: 1;
    margin-bottom: 0;
}

/* Buttons */
.btn {
    padding: 10px 20px;
    border: none;
    border-radius: 25px;
    cursor: pointer;
    font-weight: 600;
    transition: var(--transition-standard);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
}

.btn-primary {
    background: linear-gradient(135deg, var(--ufv-light-green) 0%, var(--ufv-green) 100%);
    color: white;
    box-shadow: 0 4px 12px rgba(0, 154, 68, 0.2);
}

.btn-primary:hover {
    background: linear-gradient(135deg, var(--ufv-green) 0%, #004d29 100%);
    transform: translateY(-3px);
    box-shadow: 0 6px 15px rgba(0, 154, 68, 0.3);
}

.btn-primary:active {
    transform: translateY(1px);
}

.btn-secondary {
    background: linear-gradient(135deg, #8395a7 0%, #6c757d 100%);
    color: white;
    box-shadow: 0 4px 12px rgba(108, 117, 125, 0.2);
}

.btn-secondary:hover {
    background: linear-gradient(135deg, #6c757d 0%, #5a6268 100%);
    transform: translateY(-3px);
    box-shadow: 0 6px 15px rgba(108, 117, 125, 0.3);
}

.btn-danger {
    background: linear-gradient(135deg, #ff7675 0%, #dc3545 100%);
    color: white;
    box-shadow: 0 4px 12px rgba(220, 53, 69, 0.2);
}

.btn-danger:hover {
    background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
    transform: translateY(-3px);
    box-shadow: 0 6px 15px rgba(220, 53, 69, 0.3);
}

.btn-sm {
    padding: 6px 12px;
    font-size: 0.85rem;
    border-radius: 15px;
}

/* Status Badge */
.status-badge {
    display: inline-flex;
    align-items: center;
    padding: 5px 10px;
    border-radius: 15px;
    font-size: 0.8rem;
    font-weight: 600;
    transition: var(--transition-standard);
}

.status-badge::before {
    content: '';
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 5px;
}

.status-not-started {
    background-color: rgba(231, 76, 60, 0.15);
    color: #e74c3c;
}

.status-not-started::before {
    background-color: #e74c3c;
}

.status-in-progress {
    background-color: rgba(243, 156, 18, 0.15);
    color: #f39c12;
}

.status-in-progress::before {
    background-color: #f39c12;
}

.status-completed {
    background-color: rgba(46, 204, 113, 0.15);
    color: #2ecc71;
}

.status-completed::before {
    background-color: #2ecc71;
}

.status-badge:hover {
    transform: scale(1.05);
}

/* Alert Messages */
.alert {
    padding: 15px 20px;
    border-radius: 8px;
    margin-bottom: 20px;
    position: relative;
    animation: slideInTop 0.5s ease-out;
}

@keyframes slideInTop {
    from {
        opacity: 0;
        transform: translateY(-20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.alert-success {
    background-color: #d4edda;
    color: #155724;
    border-left: 4px solid #2ecc71;
}

.alert-danger {
    background-color: #f8d7da;
    color: #721c24;
    border-left: 4px solid #e74c3c;
}

/* Empty State */
.empty-state {
    text-align: center;
    padding: 40px;
    color: #6c757d;
    border: 2px dashed #ddd;
    border-radius: 10px;
    margin: 20px 0;
    transition: var(--transition-standard);
}

.empty-state:hover {
    border-color: var(--ufv-accent);
    background-color: rgba(29, 161, 242, 0.05);
}

.empty-state p {
    margin-bottom: 15px;
    font-size: 1.1rem;
}

/* Responsive */
@media (max-width: 768px) {
    .container {
        grid-template-columns: 1fr;
        padding: 0 20px;
    }
    
    .assignment-row {
        grid-template-columns: 1fr;
        gap: 8px;
    }
    
    .form-row {
        flex-direction: column;
        gap: 15px;
    }
    
    .nav-links {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
    }
    
    .nav-links::-webkit-scrollbar {
        display: none;
    }
    
    .modal-content {
        max-width: 90%;
        padding: 20px;
    }
}

/* Dark Mode Support */
@media (prefers-color-scheme: dark) {
    body {
        background-color: #121212;
        color: #e0e0e0;
    }
    
    .dashboard, .classes-container, .class-card, .modal-content {
        background-color: #1e1e1e;
        color:rgb(41, 250, 121);
    }
    
    .welcome-card, .info-item:hover {
        background: linear-gradient(to right, #2a2a2a, #1e1e1e);
    }
    
    .assignment-item {
        background-color: #2a2a2a;
    }
    
    .assignment-item:hover {
        background-color: #333;
    }
    
    .section-header {
        border-bottom-color: #333;
    }
    
    .assignment-row:nth-child(even) {
        background-color: #2a2a2a;
    }
    
    .info-label {
        color: #aaa;
    }
    
    .info-value, .assignment-title {
        color: #e0e0e0;
    }
    
    .assignment-course {
        color: #aaa;
    }
    
    .form-group input,
    .form-group textarea,
    .form-group select {
        background-color: #333;
        border-color: #444;
        color: #e0e0e0;
    }
    
    .close-btn:hover {
        background-color: #333;
    }
    
    .empty-state {
        border-color: #444;
    }
}

/* Accessibility Improvements */
:focus {
    outline: 3px solid var(--ufv-accent);
    outline-offset: 2px;
}

.btn:focus, .nav-links a:focus {
    box-shadow: 0 0 0 3px rgba(29, 161, 242, 0.5);
}

/* Animation Control - Respect reduced motion preferences */
@media (prefers-reduced-motion: reduce) {
    *, ::before, ::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
    }
}

/* Add JavaScript Hook for Animation Control */
.js-scroll-trigger {
    opacity: 0;
    transform: translateY(20px);
    transition: opacity 0.6s ease, transform 0.6s ease;
}

.js-scroll-trigger.visible {
    opacity: 1;
    transform: translateY(0);
}

/* New Loading Animation */
.loading-spinner {
    display: inline-block;
    width: 30px;
    height: 30px;
    border: 3px solid rgba(0, 105, 55, 0.3);
    border-radius: 50%;
    border-top-color: var(--ufv-green);
    animation: spin 1s ease-in-out infinite;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
        </style>
</head>
<body>
   <!-- Header -->
<header class="header">
    <h1>UFV Class Planner</h1>
    <div class="user-info">
    <?php 
    // First check if profile_pictures exists and is not empty
    if (!empty($profile['picture'])): 
        // Check if the path already includes the upload directory
        if (strpos($profile['picture'], 'uploads/profile_pictures/') === 0) {
            $profilePic = $profile['picture'];
        } else {
            $profilePic = 'uploads/profile_pictures/' . $profile['picture'];
        }
    ?>
        <img src="<?php echo htmlspecialchars($profilePic); ?>" alt="Profile">
    <?php else: ?>
        <img src="images/default-profile.png" alt="Profile">
    <?php endif; ?>
    <span class="user-name"><?php echo htmlspecialchars($profile['name']); ?></span>
</div>
</header>
    
    <!-- Navigation Links -->
    <div class="nav-links">
        <a href="dashboard.php">Dashboard</a>
        <a href="directory.php">Directory</a>
        <a href="profile.php">My Profile</a>
        <a href="logout.php">Logout</a>
    </div>
    
    <!-- Main Container -->
    <div class="container">
        <!-- Left Column - Dashboard -->
        <div class="dashboard">
            <!-- Welcome Card -->
            <div class="welcome-card">
                <h2>Welcome, <?php echo htmlspecialchars($profile['name']); ?>!</h2>
                <p>Manage your classes and assignments all in one place.</p>
            </div>
            
            <!-- Upcoming Assignments -->
            <div class="upcoming-section">
                <div class="section-header">
                    <h2>Upcoming Deadlines</h2>
                </div>
                
                <div class="upcoming-list">
                    <?php 
                    if ($upcoming_result->num_rows > 0): 
                        while ($assignment = $upcoming_result->fetch_assoc()): 
                            $priority_class = 'priority-' . strtolower($assignment['priority']);
                            $due_date = strtotime($assignment['due_date']);
                            $days_left = ceil((strtotime(date('Y-m-d', $due_date)) - strtotime(date('Y-m-d'))) / (60 * 60 * 24));
                    ?>
                        <div class="assignment-item">
                            <div class="assignment-info">
                                <div class="assignment-title">
                                    <?php echo htmlspecialchars($assignment['title']); ?>
                                    <span class="priority-label <?php echo $priority_class; ?>">
                                        <?php echo htmlspecialchars($assignment['priority']); ?>
                                    </span>
                                </div>
                                <div class="assignment-course"><?php echo htmlspecialchars($assignment['course_code'] . ' - ' . $assignment['course_name']); ?></div>
                            </div>
                            <div class="assignment-date">
                                <?php 
                                    echo date('M d', $due_date); 
                                    if ($days_left == 0) {
                                        echo ' (Today)';
                                    } elseif ($days_left == 1) {
                                        echo ' (Tomorrow)';
                                    } else {
                                        echo ' (' . $days_left . ' days)';
                                    }
                                ?>
                            </div>
                        </div>
                    <?php 
                        endwhile; 
                    else: 
                    ?>
                        <div class="empty-state">
                            <p>No upcoming deadlines for the next 7 days.</p>
                        </div>
                    <?php endif; ?>
                </div>
                
                <button class="btn btn-primary" onclick="showModal('addAssignmentModal')">Add New Assignment</button>
            </div>
        </div>
        
        <!-- Right Column - Classes -->
        <div class="classes-container">
            <div class="section-header">
                <h2>My Classes</h2>
                <button class="btn btn-primary" onclick="showModal('addClassModal')">Add New Class</button>
            </div>
            
            <?php if ($classes_result->num_rows > 0): ?>
                <?php while ($class = $classes_result->fetch_assoc()): ?>
                    <div class="class-card">
                        <div class="class-header">
                            <h3 class="class-title">
                                <span class="class-code"><?php echo htmlspecialchars($class['course_code']); ?></span>
                                <?php echo htmlspecialchars($class['course_name']); ?>
                            </h3>
                            <div>
                                <button class="btn btn-sm btn-danger" onclick="confirmDelete(<?php echo $class['id']; ?>)">Delete</button>
                            </div>
                        </div>
                        <div class="class-content">
                            <div class="class-info">
                                <div class="info-item">
                                    <span class="info-label">Instructor</span>
                                    <span class="info-value"><?php echo htmlspecialchars($class['instructor']); ?></span>
                                </div>
                                <div class="info-item">
                                    <span class="info-label">Schedule</span>
                                    <span class="info-value"><?php echo htmlspecialchars($class['schedule']); ?></span>
                                </div>
                                <div class="info-item">
                                    <span class="info-label">Location</span>
                                    <span class="info-value"><?php echo htmlspecialchars($class['location']); ?></span>
                                </div>
                                <div class="info-item">
                                    <span class="info-label">Term</span>
                                    <span class="info-value">
                                        <?php 
                                            if ($class['start_date'] && $class['end_date']) {
                                                echo date('M d', strtotime($class['start_date'])) . ' - ' . date('M d, Y', strtotime($class['end_date']));
                                            } else {
                                                echo 'Not specified';
                                            }
                                        ?>
                                    </span>
                                </div>
                                <div class="info-item">
                                    <span class="info-label">Credits</span>
                                    <span class="info-value"><?php echo $class['credits']; ?></span>
                                </div>
                            </div>
                            
                            <?php if (!empty($class['notes'])): ?>
                                <div class="info-item">
                                    <span class="info-label">Notes</span>
                                    <span class="info-value"><?php echo nl2br(htmlspecialchars($class['notes'])); ?></span>
                                </div>
                            <?php endif; ?>
                            
                            <div class="class-assignments">
                                <div class="assignments-header">
                                    <h4 class="assignments-title">Assignments & Deadlines</h4>
                                    <button class="btn btn-sm btn-primary" onclick="showAssignmentModal(<?php echo $class['id']; ?>, '<?php echo addslashes($class['course_code']); ?>')">Add Assignment</button>
                                </div>
                                
                                <?php
                                    // Fetch assignments for this class
                                    $assignments_query = $conn->prepare("SELECT * FROM assignments WHERE class_id = ? ORDER BY due_date ASC");
                                    $assignments_query->bind_param("i", $class['id']);
                                    $assignments_query->execute();
                                    $assignments_result = $assignments_query->get_result();
                                    
                                    if ($assignments_result->num_rows > 0):
                                ?>
                                    <div class="assignment-list">
                                        <div class="assignment-row" style="font-weight: 600; background-color: #f2f2f2;">
                                            <div>Title</div>
                                            <div>Due Date</div>
                                            <div>Status</div>
                                            <div>Actions</div>
                                        </div>
                                        
                                        <?php while ($assignment = $assignments_result->fetch_assoc()): ?>
                                            <div class="assignment-row">
                                                <div title="<?php echo htmlspecialchars($assignment['description']); ?>">
                                                    <?php echo htmlspecialchars($assignment['title']); ?>
                                                    <?php if ($assignment['priority'] == 'High'): ?>
                                                        <span class="priority-label priority-high">High</span>
                                                    <?php endif; ?>
                                                </div>
                                                <div><?php echo date('M d, g:i a', strtotime($assignment['due_date'])); ?></div>
                                                <div>
                                                    <span class="status-badge status-<?php echo strtolower(str_replace(' ', '-', $assignment['status'])); ?>">
                                                        <?php echo $assignment['status']; ?>
                                                    </span>
                                                </div>
                                                <div>
                                                    <form method="POST" style="display: inline;">
                                                        <input type="hidden" name="action" value="update_assignment">
                                                        <input type="hidden" name="assignment_id" value="<?php echo $assignment['id']; ?>">
                                                        <select name="status" onchange="this.form.submit()" style="padding: 2px; font-size: 0.8rem;">
                                                            <option value="Not Started" <?php if ($assignment['status'] == 'Not Started') { echo 'selected'; } ?>>Not Started</option>
                                                            <option value="In Progress" <?php if ($assignment['status'] == 'In Progress') { echo 'selected'; } ?>>In Progress</option>
                                                            <option value="Completed" <?php if ($assignment['status'] == 'Completed') { echo 'selected'; } ?>>Completed</option>
                                                        </select>
                                                    </form>
                                                    <form method="POST<form method="POST" style="display: inline;">
                                                        <input type="hidden" name="action" value="delete_assignment">
                                                        <input type="hidden" name="assignment_id" value="<?php echo $assignment['id']; ?>">
                                                        <button type="submit" class="btn btn-sm btn-danger" style="margin-left: 5px;">Delete</button>
                                                    </form>
                                                </div>
                                            </div>
                                        <?php endwhile; ?>
                                    </div>
                                <?php else: ?>
                                    <div class="empty-state">
                                        <p>No assignments added yet.</p>
                                    </div>
                                <?php endif; ?>
                            </div>
                        </div>
                    </div>
                <?php endwhile; ?>
            <?php else: ?>
                <div class="empty-state">
                    <p>You haven't added any classes yet.</p>
                    <button class="btn btn-primary" onclick="showModal('addClassModal')">Add Your First Class</button>
                </div>
            <?php endif; ?>
        </div>
    </div>
    
    <!-- Add Class Modal -->
    <div id="addClassModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3>Add New Class</h3>
                <button class="close-btn" onclick="hideModal('addClassModal')">&times;</button>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="add_class">
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="course_code">Course Code*</label>
                        <input type="text" id="course_code" name="course_code" required placeholder="e.g. COMP 120">
                    </div>
                    <div class="form-group">
                        <label for="credits">Credits</label>
                        <input type="number" id="credits" name="credits" step="0.5" min="0" max="6" value="3">
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="course_name">Course Name*</label>
                    <input type="text" id="course_name" name="course_name" required placeholder="e.g. Introduction to Computer Science">
                </div>
                
                <div class="form-group">
                    <label for="instructor">Instructor</label>
                    <input type="text" id="instructor" name="instructor" placeholder="e.g. Dr. Jane Smith">
                </div>
                
                <div class="form-group">
                    <label for="schedule">Schedule</label>
                    <input type="text" id="schedule" name="schedule" placeholder="e.g. MWF 10:30am-11:20am">
                </div>
                
                <div class="form-group">
                    <label for="location">Location</label>
                    <input type="text" id="location" name="location" placeholder="e.g. Abbotsford Campus, A225">
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="start_date">Start Date</label>
                        <input type="date" id="start_date" name="start_date">
                    </div>
                    <div class="form-group">
                        <label for="end_date">End Date</label>
                        <input type="date" id="end_date" name="end_date">
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="notes">Notes</label>
                    <textarea id="notes" name="notes" placeholder="Any additional notes about this class"></textarea>
                </div>
                
                <button type="submit" class="btn btn-primary">Add Class</button>
            </form>
        </div>
    </div>
    
    <!-- Add Assignment Modal -->
    <div id="addAssignmentModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3>Add New Assignment</h3>
                <button class="close-btn" onclick="hideModal('addAssignmentModal')">&times;</button>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="add_assignment">
                <input type="hidden" id="class_id" name="class_id" value="">
                
                <div class="form-group">
                    <label for="class_select">Class</label>
                    <select id="class_select" name="class_id" required>
                        <option value="">Select a class</option>
                        <?php 
                        // Reset the result pointer
                        $classes_result->data_seek(0);
                        while ($class = $classes_result->fetch_assoc()): 
                        ?>
                            <option value="<?php echo $class['id']; ?>"><?php echo htmlspecialchars($class['course_code'] . ' - ' . $class['course_name']); ?></option>
                        <?php endwhile; ?>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="title">Assignment Title*</label>
                    <input type="text" id="title" name="title" required placeholder="e.g. Midterm Exam, Project 1">
                </div>
                
                <div class="form-group">
                    <label for="description">Description</label>
                    <textarea id="description" name="description" placeholder="Details about the assignment"></textarea>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="due_date">Due Date & Time*</label>
                        <input type="datetime-local" id="due_date" name="due_date" required>
                    </div>
                    <div class="form-group">
                        <label for="priority">Priority</label>
                        <select id="priority" name="priority">
                            <option value="Low">Low</option>
                            <option value="Medium" selected>Medium</option>
                            <option value="High">High</option>
                        </select>
                    </div>
                </div>
                
                <button type="submit" class="btn btn-primary">Add Assignment</button>
            </form>
        </div>
    </div>
    
    <!-- Delete Confirmation Modal -->
    <div id="deleteConfirmModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3>Confirm Delete</h3>
                <button class="close-btn" onclick="hideModal('deleteConfirmModal')">&times;</button>
            </div>
            <p>Are you sure you want to delete this class? All associated assignments will also be deleted.</p>
            <form method="POST">
                <input type="hidden" name="action" value="delete_class">
                <input type="hidden" id="delete_class_id" name="class_id" value="">
                <div style="display: flex; justify-content: space-between; margin-top: 20px;">
                    <button type="button" class="btn btn-secondary" onclick="hideModal('deleteConfirmModal')">Cancel</button>
                    <button type="submit" class="btn btn-danger">Delete</button>
                </div>
            </form>
        </div>
    </div>
    
    <script>
        // Show modal dialog
        function showModal(modalId) {
            document.getElementById(modalId).style.display = "flex";
        }
        
        // Hide modal dialog
        function hideModal(modalId) {
            document.getElementById(modalId).style.display = "none";
        }
        
        // Show assignment modal with class pre-selected
        function showAssignmentModal(classId, courseCode) {
            document.getElementById('class_id').value = classId;
            
            // Find and select the correct option in the dropdown
            const selectElement = document.getElementById('class_select');
            for (let i = 0; i < selectElement.options.length; i++) {
                if (selectElement.options[i].value == classId) {
                    selectElement.selectedIndex = i;
                    break;
                }
            }
            
            showModal('addAssignmentModal');
        }
        
        // Confirm class deletion
        function confirmDelete(classId) {
            document.getElementById('delete_class_id').value = classId;
            showModal('deleteConfirmModal');
        }
        
        // Close modals when clicking outside content
        window.onclick = function(event) {
            const modals = document.getElementsByClassName('modal');
            for (let i = 0; i < modals.length; i++) {
                if (event.target == modals[i]) {
                    modals[i].style.display = "none";
                }
            }
        }
        
        // Set today's date as default for assignment due date
        document.addEventListener('DOMContentLoaded', function() {
            const now = new Date();
            const localDatetime = now.toISOString().slice(0, 16);
            if (document.getElementById('due_date')) {
                document.getElementById('due_date').value = localDatetime;
            }
        });
    </script>
</body>
</html>