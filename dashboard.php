<?php
session_start();
require_once 'config.php'; 

if (!isset($_SESSION['ufvID'])) {
    header("Location: login.php");
    exit;
}

$currentUser = $_SESSION['ufvID']; // Define $currentUser from the session
echo "Welcome, " . htmlspecialchars($currentUser);

// Fetch user profile information from the profiles table
$query = $conn->prepare("SELECT * FROM profiles WHERE ufvID = ?");
$query->bind_param("s", $currentUser);
$query->execute();
$result = $query->get_result();
$userProfile = $result->fetch_assoc();

if (!$userProfile) {
    // If no profile is found, log out or handle error accordingly
    header("Location: logout.php");
    exit();
}

// Determine the correct profile picture path.
// If a picture exists, only prepend the uploads path if it isn't already there.
if (!empty($userProfile['picture'])) {
    if (strpos($userProfile['picture'], 'uploads/profile_pictures/') === 0) {
        $profilePic = $userProfile['picture'];
    } else {
        $profilePic = 'uploads/profile_pictures/' . $userProfile['picture'];
    }
} else {
    $profilePic = '/api/placeholder/120/120';
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>UFV Onboarding - Dashboard</title>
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
    /* Background Slider */
    .background-slider {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: -1;
      overflow: hidden;
    }
    .background-slider img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      position: absolute;
      opacity: 0;
      transition: opacity 2s ease-in-out;
    }
    .background-slider img.active {
      opacity: 1;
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
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 2rem;
      margin-top: 2rem;
    }
    .card {
      background: white;
      border-radius: 10px;
      padding: 1.5rem;
      box-shadow: var(--card-shadow);
      transition: transform var(--transition-speed);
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
    /* Profile Section */
    .profile-section {
      display: flex;
      align-items: start;
      gap: 2rem;
      margin-bottom: 2rem;
    }
    .profile-picture {
      width: 120px;
      height: 120px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid var(--accent-color);
    }
    .profile-info {
      flex-grow: 1;
    }
    .profile-info h2 {
      margin-top: 0;
      color: var(--primary-color);
    }
    /* Buttons */
    button {
      width: 100%;
      padding: 0.8rem 1.2rem;
      background: var(--primary-color);
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      transition: all var(--transition-speed);
    }
    button:hover {
      background: var(--secondary-color);
      transform: translateY(-2px);
    }
    button i {
      font-size: 1.1rem;
    }
    .logout-btn {
      background: #dc3545;
    }
    .logout-btn:hover {
      background: #c82333;
    }
    /* Responsive Design */
    @media (max-width: 768px) {
      .nav-links {
        display: none;
      }
      .dashboard-grid {
        grid-template-columns: 1fr;
      }
      .profile-section {
        flex-direction: column;
        align-items: center;
        text-align: center;
      }
    }
    .profile-overlay {
      background: rgba(255, 255, 255, 0.9);
      border-radius: 10px;
      padding: 1.5rem;
      display: flex;
      align-items: center;
      gap: 1.5rem;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
  </style>
</head>
<body>
  <div class="background-slider">
    <img src="https://th.bing.com/th/id/OIP.2MW_2r7oV8kImrgyqc_ItwHaFR?rs=1&pid=ImgDetMain" class="active" alt="UFV Background 1">
    <img src="https://images.fineartamerica.com/images/artworkimages/mediumlarge/3/ufv-abbotsford-main-entrance-tom-cochran.jpg" alt="UFV Background 2">
    <img src="https://www.edgeip.com/images/FCK/Image/202202/UFV-GlobalStudentAssociates.jpg" alt="UFV Background 3">
    <img src="https://www.ufv.ca/media/assets/campus-planning/photos/Abbotsford-campus-aerial-shot.jpg" alt="UFV Background 4">
    <img src="https://i.cbc.ca/1.5740277.1601084778!/fileImage/httpImage/image.jpg_gen/derivatives/16x9_620/university-of-the-fraser-valley.jpg" alt="UFV Background 5">
    <img src="./IMG_4671.jpg" alt="UFV Background 6">
    <img src="./IMG_4672.jpg" alt="UFV Background 7">
    <img src="./IMG_4673.jpg" alt="UFV Background 8">
    <img src="./IMG_4674.jpg" alt="UFV Background 9">
    <img src="./IMG_4677.jpg" alt="UFV Background 10">
  </div>
  <!-- Navigation Bar -->
  <nav class="navbar">
    <div class="nav-content">
      <div class="nav-brand">
        <img src="https://cdn.freelogovectors.net/wp-content/uploads/2020/01/ufv-logo.png" alt="UFV Logo">
        <h1>UFV Onboarding</h1>
      </div>
      <div class="nav-links">
        <a href="dashboard.php"><i class="fas fa-home"></i> Dashboard</a>
        <a href="class.php"><i class="fas fa-graduation-cap"></i> Learning</a>
        <a href="help.html"><i class="fas fa-question-circle"></i> Help</a>
      </div>
      <div class="user-menu">
        <button class="logout-btn" onclick="logout()" title="Logout">
          <i class="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </div>
  </nav>
  <main>
    <section class="profile-section">
      <div class="profile-overlay">
        <!-- Use PHP to set the correct profile picture -->
        <img id="profilePicture" class="profile-picture" src="<?php echo htmlspecialchars($profilePic); ?>" alt="Profile">
        <div class="profile-info">
          <h2>Welcome, <span id="userName"><?php echo htmlspecialchars($userProfile['name']); ?></span>!</h2>
          <p><strong>Position:</strong> <span id="position"><?php echo htmlspecialchars($userProfile['position']); ?></span></p>
          <p><strong>Department:</strong> <span id="department"><?php echo htmlspecialchars($userProfile['department']); ?></span></p>
        </div>
      </div>
    </section>
    <div class="dashboard-grid">
      <!-- Quick Links Card -->
      <div class="card">
        <h2><i class="fas fa-link"></i> Quick Links</h2>
        <button id="viewOrgChartButton" onclick="navigateTo('organization.html')" style="margin-bottom: 1rem;">
          <i class="fas fa-sitemap"></i>
          Organization Chart
        </button>
        <button id="viewPayButton" onclick="navigateTo('pay.php')" style="margin-bottom: 1rem;">
          <i class="fas fa-dollar-sign"></i>
          View Student Information
        </button>
        <button id="viewDirectoryButton" onclick="navigateTo('directory.php')">
          <i class="fas fa-address-book"></i>
          Student Directory & Messaging Portal 
        </button>
      </div>
      <!-- Profile Details Card -->
      <div class="card">
        <h2><i class="fas fa-id-card"></i> Profile Details</h2>
        <p><strong>Skills:</strong> <span id="skills"><?php echo htmlspecialchars($userProfile['skills']); ?></span></p>
        <p><strong>Phone:</strong> <span id="phone"><?php echo htmlspecialchars($userProfile['phone']); ?></span></p>
        <p><strong>Email:</strong> <span id="email"><?php echo htmlspecialchars($userProfile['email']); ?></span></p>
        <button onclick="navigateTo('profile.php')">
          <i class="fas fa-user-cog"></i>
          Manage Profile
        </button>
      </div>
    </div>
  </main>
  <script>
    // Background Slider
    let currentSlide = 0;
    const slides = document.querySelectorAll('.background-slider img');
    function showNextSlide() {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }
    setInterval(showNextSlide, 5000);
    // Navigation and Utility Functions
    function navigateTo(page) {
      window.location.href = page;
    }
    function logout() {
      fetch('logout.php', {
        method: 'POST',
        credentials: 'same-origin'
      }).then(response => {
        if (response.ok) {
          window.location.href = 'login.php';
        }
      }).catch(error => {
        console.error('Logout error:', error);
        alert('Error logging out. Please try again.');
      });
    }
  </script>
</body>
</html>