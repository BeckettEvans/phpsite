<?php
session_start();
//use FinalProject\Config; // Removed unused use statement

// Include the configuration file that establishes the database connection.
// Assuming your database connection details are in a file named config.php
include 'config.php';

// Check if the user is logged in
if (!isset($_SESSION['ufvID'])) {
    header("Location: login.php");
    exit;
}

$currentUser = $_SESSION['ufvID'];



// Fetch user profile information
$query = $conn->prepare("SELECT * FROM profiles WHERE ufvID = ?");
$query->bind_param("s", $currentUser);
$query->execute();
$result = $query->get_result();
$userProfile = $result->fetch_assoc();

if (!$userProfile) {
    header("Location: logout.php");
    exit();
}

// Determine the correct profile picture path
if (!empty($userProfile['picture'])) {
    if (strpos($userProfile['picture'], 'uploads/profile_pictures/') === 0) {
        $profilePic = $userProfile['picture'];
    } else {
        $profilePic = 'uploads/profile_pictures/' . $userProfile['picture'];
    }
} else {
    $profilePic = '/api/placeholder/120/120';
}

// Fetch user's courses
$courseQuery = $conn->prepare("SELECT * FROM courses WHERE ufvID = ? ORDER BY course_name ASC");
$courseQuery->bind_param("s", $currentUser);
$courseQuery->execute();
$courseResult = $courseQuery->get_result();
$courses = [];
while ($row = $courseResult->fetch_assoc()) {
    $courses[] = $row;
}

// Fetch user's assignments
$assignmentQuery = $conn->prepare("SELECT * FROM assignments WHERE ufvID = ? ORDER BY due_date ASC");
$assignmentQuery->bind_param("s", $currentUser);
$assignmentQuery->execute();
$assignmentResult = $assignmentQuery->get_result();
$assignments = [];
while ($row = $assignmentResult->fetch_assoc()) {
    $assignments[] = $row;
}

// Process course form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['add_course'])) {
    $courseName = $_POST['course_name'];
    $courseCode = $_POST['course_code'];
    $instructor = $_POST['instructor'];
    $schedule = $_POST['schedule'];
    $location = $_POST['location'];
    
    $insertCourse = $conn->prepare("INSERT INTO courses (ufvID, course_name, course_code, instructor, schedule, location) VALUES (?, ?, ?, ?, ?, ?)");
    $insertCourse->bind_param("ssssss", $currentUser, $courseName, $courseCode, $instructor, $schedule, $location);
    
    if ($insertCourse->execute()) {
        header("Location: course_planner.php?course_added=success");
        exit();
    } else {
        $courseError = "Error adding course: " . $conn->error;
    }
}

// Process assignment form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['add_assignment'])) {
    $courseId = $_POST['course_id'];
    $title = $_POST['title'];
    $description = $_POST['description'];
    $dueDate = $_POST['due_date'];
    $dueTime = $_POST['due_time'];
    $priority = $_POST['priority'];
    $status = 'Pending';
    
    $insertAssignment = $conn->prepare("INSERT INTO assignments (ufvID, course_id, title, description, due_date, due_time, priority, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $insertAssignment->bind_param("sissssss", $currentUser, $courseId, $title, $description, $dueDate, $dueTime, $priority, $status);
    
    if ($insertAssignment->execute()) {
        header("Location: course_planner.php?assignment_added=success");
        exit();
    } else {
        $assignmentError = "Error adding assignment: " . $conn->error;
    }
}

// Process assignment status update
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['update_assignment'])) {
    $assignmentId = $_POST['assignment_id'];
    $status = $_POST['status'];
    
    $updateAssignment = $conn->prepare("UPDATE assignments SET status = ? WHERE id = ? AND ufvID = ?");
    $updateAssignment->bind_param("sis", $status, $assignmentId, $currentUser);
    
    if ($updateAssignment->execute()) {
        echo json_encode(['success' => true]);
        exit();
    } else {
        echo json_encode(['success' => false, 'error' => $conn->error]);
        exit();
    }
}

// Process assignment deletion
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['delete_assignment'])) {
    $assignmentId = $_POST['assignment_id'];
    
    $deleteAssignment = $conn->prepare("DELETE FROM assignments WHERE id = ? AND ufvID = ?");
    $deleteAssignment->bind_param("is", $assignmentId, $currentUser);
    
    if ($deleteAssignment->execute()) {
        echo json_encode(['success' => true]);
        exit();
    } else {
        echo json_encode(['success' => false, 'error' => $conn->error]);
        exit();
    }
}

// Process course deletion
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['delete_course'])) {
    $courseId = $_POST['course_id'];
    
    // Begin transaction
    $conn->begin_transaction();
    
    try {
        // First delete all assignments for this course
        $deleteAssignments = $conn->prepare("DELETE FROM assignments WHERE course_id = ? AND ufvID = ?");
        $deleteAssignments->bind_param("is", $courseId, $currentUser);
        $deleteAssignments->execute();
        
        // Then delete the course
        $deleteCourse = $conn->prepare("DELETE FROM courses WHERE id = ? AND ufvID = ?");
        $deleteCourse->bind_param("is", $courseId, $currentUser);
        $deleteCourse->execute();
        
        // Commit the transaction
        $conn->commit();
        
        echo json_encode(['success' => true]);
        exit();
    } catch (Exception $e) {
        // Roll back the transaction in case of error
        $conn->rollback();
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        exit();
    }
}

// Search UFV courses
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['search_query'])) {
    $searchQuery = $_GET['search_query'];
    
    // This would be replaced with actual API call or web scraping
    // For demo purposes, we'll return mock data
    $mockCourses = [
        ['course_code' => 'COMP 120', 'course_name' => 'Introduction to Computer Science', 'instructor' => 'Dr. Jane Smith'],
        ['course_code' => 'COMP 150', 'course_name' => 'Introduction to Programming', 'instructor' => 'Prof. John Doe'],
        ['course_code' => 'COMP 155', 'course_name' => 'Object-Oriented Programming', 'instructor' => 'Dr. Alice Johnson'],
        ['course_code' => 'MATH 111', 'course_name' => 'Calculus I', 'instructor' => 'Dr. Robert Brown'],
        ['course_code' => 'MATH 112', 'course_name' => 'Calculus II', 'instructor' => 'Prof. Emily Davis']
    ];
    
    $filteredCourses = array_filter($mockCourses, function($course) use ($searchQuery) {
        return stripos($course['course_code'], $searchQuery) !== false ||
               stripos($course['course_name'], $searchQuery) !== false ||
               stripos($course['instructor'], $searchQuery) !== false;
    });
    
    echo json_encode(array_values($filteredCourses));
    exit();
}
?>


<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>UFV Onboarding - Course Planner</title>
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
  <style>
    :root {
      --primary-color: #00703C; 
      --secondary-color: #2d6e9e;
      --accent-color: #FFB81C; 
      --text-color: #333;
      --background-color: #f8f9fa;
      --card-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      --transition-speed: 0.3s;
      --danger-color: #dc3545;
      --success-color: #28a745;
      --warning-color: #ffc107;
      --info-color: #17a2b8;
    }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: var(--background-color);
      margin: 0;
      padding: 0;
      color: var(--text-color);
    }
    /* Navigation Styles */
    .navbar {
      background: var(--primary-color);
      padding: 1rem 2rem;
      position: fixed;
      width: 100%;
      top: 0;
      z-index: 1000;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .nav-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 1200px;
      margin: 0 auto;
    }
    .nav-brand {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .nav-brand img {
      height: 40px;
    }
    .nav-brand h1 {
      color: white;
      margin: 0;
      font-size: 1.5rem;
    }
    .nav-links {
      display: flex;
      gap: 2rem;
    }
    .nav-links a {
      color: white;
      text-decoration: none;
      font-weight: 500;
      transition: color var(--transition-speed);
    }
    .nav-links a:hover {
      color: var(--accent-color);
    }
    .user-menu {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .user-menu img {
      width: 35px;
      height: 35px;
      border-radius: 50%;
      border: 2px solid white;
    }
    /* Main Content */
    main {
      margin-top: 80px;
      padding: 2rem;
      max-width: 1200px;
      margin-left: auto;
      margin-right: auto;
    }
    .dashboard-grid {
      display: grid;
      grid-template-columns: 1fr 2fr;
      gap: 2rem;
      margin-top: 2rem;
    }
    .card {
      background: white;
      border-radius: 10px;
      padding: 1.5rem;
      box-shadow: var(--card-shadow);
      transition: transform var(--transition-speed);
      margin-bottom: 2rem;
    }
    .card:hover {
      transform: translateY(-5px);
    }
    .card h2 {
      color: var(--primary-color);
      font-size: 1.25rem;
      margin-top: 0;
      margin-bottom: 1.5rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .card h2 i {
      color: var(--accent-color);
    }
    /* Buttons */
    button, .btn {
      padding: 0.8rem 1.2rem;
      background: var(--primary-color);
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 1rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      transition: all var(--transition-speed);
      text-decoration: none;
    }
    button:hover, .btn:hover {
      background: var(--secondary-color);
      transform: translateY(-2px);
    }
    button i, .btn i {
      font-size: 1.1rem;
    }
    .btn-block {
      width: 100%;
      display: block;
    }
    .btn-danger {
      background: var(--danger-color);
    }
    .btn-danger:hover {
      background: #bd2130;
    }
    .btn-success {
      background: var(--success-color);
    }
    .btn-success:hover {
      background: #218838;
    }
    .btn-warning {
      background: var(--warning-color);
      color: #212529;
    }
    .btn-warning:hover {
      background: #e0a800;
    }
    .btn-info {
      background: var(--info-color);
    }
    .btn-info:hover {
      background: #138496;
    }
    .btn-sm {
      padding: 0.4rem 0.8rem;
      font-size: 0.875rem;
    }
    /* Form Styles */
    .form-group {
      margin-bottom: 1.5rem;
    }
    label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 500;
    }
    input[type="text"],
    input[type="date"],
    input[type="time"],
    input[type="search"],
    select,
    textarea {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid #ced4da;
      border-radius: 6px;
      font-size: 1rem;
      transition: border-color var(--transition-speed);
    }
    input[type="text"]:focus,
    input[type="date"]:focus,
    input[type="time"]:focus,
    input[type="search"]:focus,
    select:focus,
    textarea:focus {
      border-color: var(--primary-color);
      outline: none;
    }
    /* Tabs */
    .tabs {
      display: flex;
      border-bottom: 1px solid #dee2e6;
      margin-bottom: 1.5rem;
    }
    .tab {
      padding: 0.75rem 1.5rem;
      cursor: pointer;
      border: 1px solid transparent;
      border-top-left-radius: 6px;
      border-top-right-radius: 6px;
      margin-bottom: -1px;
      transition: all var(--transition-speed);
    }
    .tab.active {
      border-color: #dee2e6 #dee2e6 #fff;
      background-color: #fff;
      color: var(--primary-color);
      font-weight: 500;
    }
    .tab:hover:not(.active) {
      background-color: rgba(0, 112, 60, 0.1);
    }
    .tab-content {
      display: none;
    }
    .tab-content.active {
      display: block;
    }
    /* Course and Assignment Lists */
    .course-list, .assignment-list {
      margin-top: 1.5rem;
    }
    .course-item, .assignment-item {
      background: white;
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 1rem;
      box-shadow: var(--card-shadow);
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: transform var(--transition-speed);
    }
    .course-item:hover, .assignment-item:hover {
      transform: translateY(-3px);
    }
    .course-details, .assignment-details {
      flex-grow: 1;
    }
    .course-details h3, .assignment-details h3 {
      margin-top: 0;
      margin-bottom: 0.5rem;
      color: var(--primary-color);
    }
    .course-actions, .assignment-actions {
      display: flex;
      gap: 0.5rem;
    }
    /* Priority badges */
    .badge {
      display: inline-block;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.875rem;
      font-weight: 500;
    }
    .badge-high {
      background-color: var(--danger-color);
      color: white;
    }
    .badge-medium {
      background-color: var(--warning-color);
      color: #212529;
    }
    .badge-low {
      background-color: var(--info-color);
      color: white;
    }
    .badge-completed {
      background-color: var(--success-color);
      color: white;
    }
    .badge-pending {
      background-color: var(--secondary-color);
      color: white;
    }
    /* Search Results */
    .search-results {
      position: absolute;
      z-index: 1000;
      background: white;
      border-radius: 6px;
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
      width: 100%;
      max-height: 300px;
      overflow-y: auto;
      display: none;
    }
    .search-result-item {
      padding: 0.75rem 1rem;
      cursor: pointer;
      border-bottom: 1px solid #f0f0f0;
      transition: background-color var(--transition-speed);
    }
    .search-result-item:hover {
      background-color: #f8f9fa;
    }
    .search-result-item:last-child {
      border-bottom: none;
    }
    /* Calendar View */
    .calendar {
      margin-top: 1.5rem;
    }
    .calendar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .calendar-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 0.5rem;
    }
    .calendar-day-header {
      text-align: center;
      font-weight: 500;
      padding: 0.5rem;
    }
    .calendar-day {
      min-height: 100px;
      padding: 0.5rem;
      border: 1px solid #dee2e6;
      border-radius: 4px;
      position: relative;
    }
    .calendar-day-number {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      font-weight: 500;
    }
    .calendar-event {
      margin: 0.25rem 0;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.875rem;
      background-color: var(--info-color);
      color: white;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      cursor: pointer;
    }
    /* Alerts */
    .alert {
      padding: 1rem;
      border-radius: 6px;
      margin-bottom: 1.5rem;
      border-left: 4px solid;
    }
    .alert-success {
      background-color: rgba(40, 167, 69, 0.1);
      border-left-color: var(--success-color);
    }
    .alert-danger {
      background-color: rgba(220, 53, 69, 0.1);
      border-left-color: var(--danger-color);
    }
    .alert-warning {
      background-color: rgba(255, 193, 7, 0.1);
      border-left-color: var(--warning-color);
    }
    .alert-info {
      background-color: rgba(23, 162, 184, 0.1);
      border-left-color: var(--info-color);
    }
    /* Modal */
    .modal {
      display: none;
      position: fixed;
      z-index: 1050;
      left: 0;
      top: 0;
      width: 100%;
      height: 100%;
      overflow: auto;
      background-color: rgba(0, 0, 0, 0.4);
    }
    .modal-content {
      background-color: #fefefe;
      margin: 10% auto;
      padding: 1.5rem;
      border-radius: 10px;
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
      max-width: 600px;
      position: relative;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      border-bottom: 1px solid #dee2e6;
      padding-bottom: 1rem;
    }
    .modal-header h3 {
      margin: 0;
      color: var(--primary-color);
    }
    .modal-close {
      color: #aaa;
      font-size: 1.5rem;
      font-weight: bold;
      cursor: pointer;
      background: none;
      border: none;
      padding: 0;
    }
    .modal-close:hover {
      color: #555;
      background: none;
      transform: none;
    }
    .modal-body {
      margin-bottom: 1.5rem;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
      border-top: 1px solid #dee2e6;
      padding-top: 1rem;
    }
    /* Search container */
    .search-container {
      position: relative;
      margin-bottom: 1.5rem;
    }
    /* Responsive Design */
    @media (max-width: 768px) {
      .nav-links {
        display: none;
      }
      .dashboard-grid {
        grid-template-columns: 1fr;
      }
      .calendar-grid {
        grid-template-columns: repeat(1, 1fr);
      }
      .calendar-day-header {
        display: none;
      }
      .calendar-day {
        min-height: auto;
        display: flex;
        align-items: center;
      }
      .calendar-day-number {
        position: relative;
        top: 0;
        right: 0;
        margin-right: 0.5rem;
      }
    }
    /* Loading spinner */
    .loading {
      display: inline-block;
      width: 1.5rem;
      height: 1.5rem;
      border: 3px solid rgba(0, 112, 60, 0.2);
      border-radius: 50%;
      border-top-color: var(--primary-color);
      animation: spin 1s ease-in-out infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <!-- Navigation Bar -->
  <nav class="navbar">
    <div class="nav-content">
      <div class="nav-brand">
        <img src="https://cdn.freelogovectors.net/wp-content/uploads/2020/01/ufv-logo.png" alt="UFV Logo">
        <h1>UFV Onboarding</h1>
      </div>
      <div class="nav-links">
        <a href="dashboard.php"><i class="fas fa-home"></i> Dashboard</a>
        <a href="videos.php"><i class="fas fa-graduation-cap"></i> Learning</a>
        <a href="course_planner.php" class="active"><i class="fas fa-calendar-alt"></i> Course Planner</a>
        <a href="resources.html"><i class="fas fa-book"></i> Resources</a>
        <a href="help.html"><i class="fas fa-question-circle"></i> Help</a>
      </div>
      <div class="user-menu">
        <img src="<?php echo htmlspecialchars($profilePic); ?>" alt="Profile">
        <button class="logout-btn" onclick="logout()" title="Logout">
          <i class="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </div>
  </nav>
  
  <main>
    <h1><i class="fas fa-calendar-alt"></i> Course Planner</h1>
    
    <!-- Success & Error Alerts -->
    <?php if (isset($_GET['course_added']) && $_GET['course_added'] === 'success'): ?>
    <div class="alert alert-success">
      <i class="fas fa-check-circle"></i> Course added successfully!
    </div>
    <?php endif; ?>
    
    <?php if (isset($_GET['assignment_added']) && $_GET['assignment_added'] === 'success'): ?>
    <div class="alert alert-success">
      <i class="fas fa-check-circle"></i> Assignment added successfully!
    </div>
    <?php endif; ?>
    
    <?php if (isset($courseError)): ?>
    <div class="alert alert-danger">
      <i class="fas fa-exclamation-circle"></i> <?php echo $courseError; ?>
    </div>
    <?php endif; ?>
    
    <?php if (isset($assignmentError)): ?>
    <div class="alert alert-danger">
      <i class="fas fa-exclamation-circle"></i> <?php echo $assignmentError; ?>
    </div>
    <?php endif; ?>
    
    <!-- Tabs Navigation -->
    <div class="tabs">
      <div class="tab active" data-tab="courses"><i class="fas fa-book"></i> My Courses</div>
      <div class="tab" data-tab="assignments"><i class="fas fa-tasks"></i> Assignments & Projects</div>
      <div class="tab" data-tab="calendar"><i class="fas fa-calendar-alt"></i> Calendar View</div>
    </div>
    
    <!-- Courses Tab Content -->
    <div class="tab-content active" id="courses-tab">
      <div class="dashboard-grid">
        <!-- Add New Course Card -->
        <div>
          <div class="card">
            <h2><i class="fas fa-plus-circle"></i> Add New Course</h2>
            <form id="addCourseForm" method="POST" action="course_planner.php">
              <div class="search-container">
                <label for="course_search">Search UFV Courses</label>
                <input type="search" id="course_search" placeholder="Search by course code, name, or instructor...">
                <div id="search_results" class="search-results"></div>
              </div>
              
              <div class="form-group">
                <label for="course_code">Course Code</label>
                <input type="text" id="course_code" name="course_code" required>
              </div>
              
              <div class="form-group">
                <label for="course_name">Course Name</label>
                <input type="text" id="course_name" name="course_name" required>
              </div>
              
              <div class="form-group">
                <label for="instructor">Instructor</label>
                <input type="text" id="instructor" name="instructor" required>
              </div>
              
              <div class="form-group">
                <label for="schedule">Schedule (Days/Time)</label>
                <input type="text" id="schedule" name="schedule" placeholder="e.g., MWF 10:30-11:20">
              </div>
              
              <div class="form-group">
                <label for="location">Location</label>
                <input type="text" id="location" name="location" placeholder="e.g., A203">
              </div>
              
              <button type="submit" name="add_course" class="btn-block">
                <i class="fas fa-plus"></i> Add Course
              </button>
            </form>
          </div>
        </div>
        
        <!-- My Courses List Card -->
        <div>
          <div class="card">
            <h2><i class="fas fa-book"></i> My Courses</h2>
            <?php if (empty($courses)): ?>
              <p>You haven't added any courses yet. Use the form to add your first course.</p>
            <?php else: ?>
              <div class="course-list">
                <?php foreach ($courses as $course): ?>
                  <div class="course-item" data-course-id="<?php echo $course['id']; ?>">
                    <div class="course-details">
                      <h3><?php echo htmlspecialchars($course['course_code']); ?> - <?php echo htmlspecialchars($course['course_name']); ?></h3>
                      <p><strong>Instructor:</strong> <?php echo htmlspecialchars($course['instructor']); ?></p>
                      <?php if (!empty($course['schedule'])): ?>
                        <p><strong>Schedule:</strong> <?php echo htmlspecialchars($course['schedule']); ?></p>
                      <?php endif; ?>
                      <?php if (!empty($course['location'])): ?>
                        <p><strong>Location:</strong> <?php echo htmlspecialchars($course['location']); ?></p>
                      <?php endif; ?>
                    </div>
                    <div class="course-actions">
                      <button class="btn-sm btn-info view-assignments-btn" data-course-id="<?php echo $course['id']; ?>">
                        <i class="fas fa-tasks"></i> Assignments
                      </button>
                      <button class="btn-sm btn-danger delete-course-btn" data-course-id="<?php echo $course['id']; ?>">
                        <i class="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </div>
                <?php endforeach; ?>
              </div>
            <?php endif; ?>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Assignments Tab Content -->
    <div class="tab-content" id="assignments-tab">
      <div class="dashboard-grid">
        <!-- Add New Assignment Card -->
        <div>
          <div class="card">
            <h2><i class="fas fa-plus-circle"></i> Add New Assignment</h2>
            <form id="addAssignmentForm" method="POST" action="course_planner.php">
              <div class="form-group">
                <label for="course_id">Course</label>
                <select id="course_id" name="course_id" required>
                  <option value="">Select a course</option>
                  <?php foreach ($courses as $course): ?>
                    <option value="<?php echo $course['id']; ?>">
                      <?php echo htmlspecialchars($course['course_code']); ?> - <?php echo htmlspecialchars($course['course_name']); ?>
                    </option>
                  <?php endforeach; ?>
                </select>
              </div>
              
              <div class="form-group">
                <label for="title">Assignment Title</label>
                <input type="text" id="title" name="title" required>
              </div>
              
              <div class="form-group">
                <label for="description">Description</label>
                <textarea id="description" name="description" rows="3"></textarea>
              </div>
              
              <div class="form-group">
                <label for="due_date">Due Date</label>
                <input type="date" id="due_date" name="due_date" required>
              </div>
              
              <div class="form-group">
                <label for="due_time">Due Time</label>
                <input type="time" id="due_time" name="due_time">
              </div>
              
              <div class="form-group">
                <label for="priority">Priority</label>
                <select id="priority" name="priority" required>
                  <option value="High">High</option>
                  <option value="Medium" selected>Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              
              <button type="submit" name="add_assignment" class="btn-block">
                <i class="fas fa-plus"></i> Add Assignment
              </button>
            </form>
          </div>
        </div>
        
        <!-- My Assignments List Card -->
        <div>
          <div class="card">
            <h2><i class="fas fa-tasks"></i> My Assignments</h2>
            <?php if (empty($assignments)): ?>
              <p>You haven't added any assignments yet. Use the form to add your first assignment.</p>
            <?php else: ?>
              <div class="assignment-list">
                <?php foreach ($assignments as $assignment): 
                  // Find course name for this assignment
                  $courseName = '';
                  foreach ($courses as $course) {
                    if ($course['id'] == $assignment['course_id']) {
                      $courseName = $course['course_code'];
                      break;
                    }
                  }
                  
                  // Determine badge class based on priority
                  $priorityClass = 'badge-medium';
                  if ($assignment['priority'] == 'High') {
                    $priorityClass = 'badge-high';
                  } else if ($assignment['priority'] == 'Low') {
                    $priorityClass = 'badge-low';
                  }
                  
                  // Determine status badge
                  $statusClass = $assignment['status'] == 'Completed' ? 'badge-completed' : 'badge-pending';
                ?>
                  <div class="assignment-item" data-assignment-id="<?php echo $assignment['id']; ?>" data-course-id="<?php echo $assignment['course_id']; ?>">
                    <div class="assignment-details">
                      <h3>
                        <?php echo htmlspecialchars($assignment['title']); ?> 
                        <span class="badge <?php echo $priorityClass; ?>"><?php echo $assignment['priority']; ?></span>
                      </h3>
                      <p><strong>Course:</strong> <?php echo htmlspecialchars($courseName); ?></p>
                      <p><strong>Due:</strong> <?php echo date('M d, Y', strtotime($assignment['due_date'])); ?>
                        <?php if (!empty($assignment['due_time'])): ?>
                          at <?php echo date('g:i A', strtotime($assignment['due_time'])); ?>
                        <?php endif; ?>
                      </p>
                      <p><strong>Status:</strong> <span class="badge <?php echo $statusClass; ?>"><?php echo $assignment['status']; ?></span></p>
                    </div>
                    <div class="assignment-actions">
                      <button class="btn-sm <?php echo $assignment['status'] == 'Completed' ? 'btn-warning' : 'btn-success'; ?> toggle-status-btn" 
                              data-assignment-id="<?php echo $assignment['id']; ?>" 
                              data-current-status="<?php echo $assignment['status']; ?>">
                        <i class="fas <?php echo $assignment['status'] == 'Completed' ? 'fa-undo' : 'fa-check'; ?>"></i>
                        <?php echo $assignment['status'] == 'Completed' ? 'Mark Pending' : 'Mark Complete'; ?>
                      </button>
                      <button class="btn-sm btn-danger delete-assignment-btn" data-assignment-id="<?php echo $assignment['id']; ?>">
                        <i class="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </div>
                <?php endforeach; ?>
              </div>
            <?php endif; ?>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Calendar Tab Content -->
    <div class="tab-content" id="calendar-tab">
      <div class="card">
        <h2><i class="fas fa-calendar-alt"></i> Assignment Calendar</h2>
        <div class="calendar-header">
          <button id="prev-month" class="btn-sm"><i class="fas fa-chevron-left"></i></button>
          <h3 id="current-month">March 2025</h3>
          <button id="next-month" class="btn-sm"><i class="fas fa-chevron-right"></i></button>
        </div>
        <div class="calendar-grid">
          <div class="calendar-day-header">Sun</div>
          <div class="calendar-day-header">Mon</div>
          <div class="calendar-day-header">Tue</div>
          <div class="calendar-day-header">Wed</div>
          <div class="calendar-day-header">Thu</div>
          <div class="calendar-day-header">Fri</div>
          <div class="calendar-day-header">Sat</div>
          <!-- Calendar days will be generated by JavaScript -->
        </div>
      </div>
    </div>
  </main>
  
  <!-- Assignment Details Modal -->
  <div id="assignmentModal" class="modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3>Assignment Details</h3>
        <span class="modal-close">&times;</span>
      </div>
      <div class="modal-body" id="assignmentModalBody">
        <!-- Assignment details will be loaded here -->
      </div>
      <div class="modal-footer">
        <button class="btn-danger" id="modalCloseBtn">Close</button>
      </div>
    </div>
  </div>
  
  <!-- Confirmation Modal -->
  <div id="confirmationModal" class="modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3>Confirm Action</h3>
        <span class="modal-close">&times;</span>
      </div>
      <div class="modal-body">
        <p id="confirmationMessage">Are you sure you want to perform this action?</p>
      </div>
      <div class="modal-footer">
        <button class="btn-danger" id="confirmBtn">Confirm</button>
        <button class="btn" id="cancelBtn">Cancel</button>
      </div>
    </div>
  </div>
  
  <script>
    // Tab functionality
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', function() {
        // Remove active class from all tabs
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        // Add active class to clicked tab
        this.classList.add('active');
        
        // Hide all tab content
        document.querySelectorAll('.tab-content').forEach(content => {
          content.classList.remove('active');
        });
        
        // Show corresponding tab content
        document.getElementById(this.dataset.tab + '-tab').classList.add('active');
      });
    });
    
    // Course search functionality
    const searchInput = document.getElementById('course_search');
    const searchResults = document.getElementById('search_results');
    
    searchInput.addEventListener('input', function() {
      const query = this.value.trim();
      
      if (query.length < 2) {
        searchResults.style.display = 'none';
        return;
      }
      
      fetch(`course_planner.php?search_query=${encodeURIComponent(query)}`)
        .then(response => response.json())
        .then(data => {
          searchResults.innerHTML = '';
          
          if (data.length === 0) {
            const noResults = document.createElement('div');
            noResults.className = 'search-result-item';
            noResults.textContent = 'No courses found';
            searchResults.appendChild(noResults);
          } else {
            data.forEach(course => {
              const resultItem = document.createElement('div');
              resultItem.className = 'search-result-item';
              resultItem.textContent = `${course.course_code} - ${course.course_name} (${course.instructor})`;
              resultItem.addEventListener('click', () => {
                document.getElementById('course_code').value = course.course_code;
                document.getElementById('course_name').value = course.course_name;
                document.getElementById('instructor').value = course.instructor;
                searchResults.style.display = 'none';
              });
              searchResults.appendChild(resultItem);
            });
          }
          
          searchResults.style.display = 'block';
        })
        .catch(error => {
          console.error('Error searching courses:', error);
        });
    });
    
    // Hide search results when clicking outside
    document.addEventListener('click', function(event) {
      if (!searchInput.contains(event.target) && !searchResults.contains(event.target)) {
        searchResults.style.display = 'none';
      }
    });
    
    // Delete course functionality
    document.querySelectorAll('.delete-course-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const courseId = this.dataset.courseId;
        const courseName = this.closest('.course-item').querySelector('h3').textContent;
        
        // Show confirmation modal
        const confirmationModal = document.getElementById('confirmationModal');
        const confirmationMessage = document.getElementById('confirmationMessage');
        const confirmBtn = document.getElementById('confirmBtn');
        const cancelBtn = document.getElementById('cancelBtn');
        
        confirmationMessage.textContent = `Are you sure you want to delete the course "${courseName}"? This will also delete all associated assignments.`;
        confirmationModal.style.display = 'block';
        
        // Set up confirmation button
        confirmBtn.onclick = function() {
          const formData = new FormData();
          formData.append('delete_course', 1);
          formData.append('course_id', courseId);
          
          fetch('course_planner.php', {
            method: 'POST',
            body: formData
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              // Remove the course from the DOM
              document.querySelector(`.course-item[data-course-id="${courseId}"]`).remove();
              confirmationModal.style.display = 'none';
              
              // Check if there are no more courses
              const courseList = document.querySelector('.course-list');
              if (courseList && courseList.children.length === 0) {
                courseList.innerHTML = '<p>You haven\'t added any courses yet. Use the form to add your first course.</p>';
              }
              
              // Reload the page to update assignments as well
              window.location.reload();
            } else {
              alert('Error deleting course: ' + data.error);
              confirmationModal.style.display = 'none';
            }
          })
          .catch(error => {
            console.error('Error:', error);
            confirmationModal.style.display = 'none';
          });
        };
        
        // Set up cancel button
        cancelBtn.onclick = function() {
          confirmationModal.style.display = 'none';
        };
      });
    });
    
    // Delete assignment functionality
    document.querySelectorAll('.delete-assignment-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const assignmentId = this.dataset.assignmentId;
        const assignmentTitle = this.closest('.assignment-item').querySelector('h3').textContent;
        
        // Show confirmation modal
        const confirmationModal = document.getElementById('confirmationModal');
        const confirmationMessage = document.getElementById('confirmationMessage');
        const confirmBtn = document.getElementById('confirmBtn');
        
        confirmationMessage.textContent = `Are you sure you want to delete the assignment "${assignmentTitle}"?`;
        confirmationModal.style.display = 'block';
        
        // Set up confirmation button
        confirmBtn.onclick = function() {
          const formData = new FormData();
          formData.append('delete_assignment', 1);
          formData.append('assignment_id', assignmentId);
          
          fetch('course_planner.php', {
            method: 'POST',
            body: formData
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              // Remove the assignment from the DOM
              document.querySelector(`.assignment-item[data-assignment-id="${assignmentId}"]`).remove();
              confirmationModal.style.display = 'none';
              
              // Check if there are no more assignments
              const assignmentList = document.querySelector('.assignment-list');
              if (assignmentList && assignmentList.children.length === 0) {
                assignmentList.innerHTML = '<p>You haven\'t added any assignments yet. Use the form to add your first assignment.</p>';
              }
            } else {
              alert('Error deleting assignment: ' + data.error);
              confirmationModal.style.display = 'none';
            }
          })
          .catch(error => {
            console.error('Error:', error);
            confirmationModal.style.display = 'none';
          });
        };
      });
    });
    
    // Toggle assignment status functionality
    document.querySelectorAll('.toggle-status-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const assignmentId = this.dataset.assignmentId;
        const currentStatus = this.dataset.currentStatus;
        const newStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
        
        const formData = new FormData();
        formData.append('update_assignment', 1);
        formData.append('assignment_id', assignmentId);
        formData.append('status', newStatus);
        
        fetch('course_planner.php', {
          method: 'POST',
          body: formData
        })
        .then(response => response.json())
        .then(data => {
          if (data.success) {
            // Update the button and status badge
            const assignmentItem = this.closest('.assignment-item');
            const statusBadge = assignmentItem.querySelector('.badge-completed, .badge-pending');
            
            if (newStatus === 'Completed') {
              statusBadge.textContent = 'Completed';
              statusBadge.className = 'badge badge-completed';
              this.innerHTML = '<i class="fas fa-undo"></i> Mark Pending';
              this.className = 'btn-sm btn-warning toggle-status-btn';
            } else {
              statusBadge.textContent = 'Pending';
              statusBadge.className = 'badge badge-pending';
              this.innerHTML = '<i class="fas fa-check"></i> Mark Complete';
              this.className = 'btn-sm btn-success toggle-status-btn';
            }
            
            this.dataset.currentStatus = newStatus;
          } else {
            alert('Error updating assignment status: ' + data.error);
          }
        })
        .catch(error => {
          console.error('Error:', error);
        });
      });
    });
    
    // View assignments by course functionality
    document.querySelectorAll('.view-assignments-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const courseId = this.dataset.courseId;
        document.querySelector('.tab[data-tab="assignments"]').click();
        
        // Highlight assignments for this course
        document.querySelectorAll('.assignment-item').forEach(item => {
          item.style.borderLeft = '5px solid transparent';
        });
        
        const courseAssignments = document.querySelectorAll(`.assignment-item[data-course-id="${courseId}"]`);
        courseAssignments.forEach(item => {
          item.style.borderLeft = '5px solid var(--primary-color)';
        });
      });
    });
    
    // Calendar functionality
    function renderCalendar(year, month) {
      const calendarGrid = document.querySelector('.calendar-grid');
      const monthYearHeader = document.getElementById('current-month');
      const assignments = <?php echo json_encode($assignments); ?>;
      
      // Clear calendar days (keep headers)
      const dayHeaders = document.querySelectorAll('.calendar-day-header');
      calendarGrid.innerHTML = '';
      dayHeaders.forEach(header => calendarGrid.appendChild(header));
      
      // Set month and year in header
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      monthYearHeader.textContent = `${monthNames[month]} ${year}`;
      
      // Get first day of month and number of days
      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      
      // Add empty cells for days before first of month
      for (let i = 0; i < firstDay; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.className = 'calendar-day';
        calendarGrid.appendChild(emptyDay);
      }
      
      // Add days of month
      for (let day = 1; day <= daysInMonth; day++) {
        const calendarDay = document.createElement('div');
        calendarDay.className = 'calendar-day';
        
        const dayNumber = document.createElement('div');
        dayNumber.className = 'calendar-day-number';
        dayNumber.textContent = day;
        calendarDay.appendChild(dayNumber);
        
        // Check for assignments on this day
        const currentDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayAssignments = assignments.filter(assignment => assignment.due_date === currentDate);
        
        dayAssignments.forEach(assignment => {
          const event = document.createElement('div');
          event.className = 'calendar-event';
          event.textContent = assignment.title;
          event.dataset.assignmentId = assignment.id;
          
          // Color based on priority
          if (assignment.priority === 'High') {
            event.style.backgroundColor = 'var(--danger-color)';
          } else if (assignment.priority === 'Low') {
            event.style.backgroundColor = 'var(--info-color)';
          } else {
            event.style.backgroundColor = 'var(--warning-color)';
          }
          
          // Add line-through for completed assignments
          if (assignment.status === 'Completed') {
            event.style.textDecoration = 'line-through';
            event.style.opacity = '0.7';
          }
          
          calendarDay.appendChild(event);
          
          // Show assignment details on click
          event.addEventListener('click', function() {
            showAssignmentDetails(assignment);
          });
        });
        
        calendarGrid.appendChild(calendarDay);
      }
    }
    
    // Initialize calendar with current month
    let currentDate = new Date();
    let currentYear = currentDate.getFullYear();
    let currentMonth = currentDate.getMonth();
    
    renderCalendar(currentYear, currentMonth);
    
    // Next month button
    document.getElementById('next-month').addEventListener('click', function() {
      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
      renderCalendar(currentYear, currentMonth);
    });
    
    // Previous month button
    document.getElementById('prev-month').addEventListener('click', function() {
      currentMonth--;
      if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
      }
      renderCalendar(currentYear, currentMonth);
    });
    
    // Show assignment details in modal
    function showAssignmentDetails(assignment) {
      const modal = document.getElementById('assignmentModal');
      const modalBody = document.getElementById('assignmentModalBody');
      
      // Find course name
      const courses = <?php echo json_encode($courses); ?>;
      const course = courses.find(c => c.id == assignment.course_id);
      const courseName = course ? `${course.course_code} - ${course.course_name}` : 'Unknown Course';
      
      // Format due date and time
      const dueDate = new Date(assignment.due_date);
      const formattedDate = dueDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const dueTime = assignment.due_time ? new Date(`${assignment.due_date}T${assignment.due_time}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'No specific time';
      
      // Determine priority color
      let priorityColor = '#ffc107'; // Medium (warning)
      if (assignment.priority === 'High') {
        priorityColor = '#dc3545'; // Danger
      } else if (assignment.priority === 'Low') {
        priorityColor = '#17a2b8'; // Info
      }
      
      // Build content
      modalBody.innerHTML = `
        <h3 style="color: var(--primary-color);">${assignment.title}</h3>
        <p><strong>Course:</strong> ${courseName}</p>
        <p><strong>Due:</strong> ${formattedDate} at ${dueTime}</p>
        <p><strong>Priority:</strong> <span class="badge" style="background-color: ${priorityColor}; color: white;">${assignment.priority}</span></p>
        <p><strong>Status:</strong> <span class="badge ${assignment.status === 'Completed' ? 'badge-completed' : 'badge-pending'}">${assignment.status}</span></p>
        ${assignment.description ? `<p><strong>Description:</strong><br>${assignment.description}</p>` : '<p><em>No description provided</em></p>'}
      `;
      
      modal.style.display = 'block';
    }
    
    // Close modals
    document.querySelectorAll('.modal-close, #modalCloseBtn, #cancelBtn').forEach(btn => {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.modal').forEach(modal => {
          modal.style.display = 'none';
        });
      });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
      if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
      }
    });
    
    // Logout function
    function logout() {
      window.location.href = 'logout.php';
    }
  </script>
</body>
</html>
