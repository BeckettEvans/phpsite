<?php
session_start();
require_once 'config.php';

// Redirect if not logged in
if (!isset($_SESSION['ufvID'])) {
    header('Location: login.php');
    exit();
}

$ufvID = $conn->real_escape_string($_SESSION['ufvID']);

// Fetch current profile data first, so we have access to the existing picture
$query = "SELECT * FROM profiles WHERE ufvID = '$ufvID'";
$result = $conn->query($query);
$profile = $result ? $result->fetch_assoc() : [];

// Handle profile update
if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    // Sanitize and validate inputs
    $name       = $conn->real_escape_string($_POST['name'] ?? '');
    $position   = $conn->real_escape_string($_POST['position'] ?? '');
    $department = $conn->real_escape_string($_POST['department'] ?? '');
    $phone      = $conn->real_escape_string($_POST['phone'] ?? '');
    $email      = filter_var($_POST['email'] ?? '', FILTER_VALIDATE_EMAIL);
    $skills     = $conn->real_escape_string($_POST['skills'] ?? '');

    // Keep the existing picture path by default
    $picture = $profile['picture'] ?? '/api/placeholder/120/120';

    // Picture upload handling - only process if a new file was uploaded
    if (!empty($_FILES['picture']['name'])) {
        $upload_dir = 'uploads/profile_pictures/';
        
        // Create directory if it doesn't exist
        if (!is_dir($upload_dir)) {
            mkdir($upload_dir, 0755, true);
        }

        // Validate file type (allowed MIME types)
        $allowed_types = ['image/jpeg', 'image/png', 'image/gif'];
        if (!in_array($_FILES['picture']['type'], $allowed_types)) {
            $error_message = "Invalid image type. Allowed types are JPG, PNG, and GIF.";
        } else {
            // Generate a unique filename
            $filename = uniqid() . '_' . basename($_FILES['picture']['name']);
            $upload_path = $upload_dir . $filename;
            // Use __DIR__ to get the current directory of this script
            $destination = __DIR__ . '/' . $upload_path;
            
            // Attempt to move the uploaded file
            if (move_uploaded_file($_FILES['picture']['tmp_name'], $destination)) {
                // Store relative path without a leading slash for consistency
                $picture = $upload_path;
                
                // Debug logging
                error_log('Profile Picture Uploaded: ' . $picture);
                error_log('Destination Path: ' . $destination);
                error_log('File Exists: ' . (file_exists($destination) ? 'Yes' : 'No'));
            } else {
                // Log upload failure
                error_log('Profile Picture Upload Failed');
                error_log('Error Details: ' . print_r($_FILES['picture'], true));
                $error_message = "Failed to upload profile picture.";
            }
        }
    }

    // Only proceed with update if there's no error
    if (!isset($error_message)) {
        // Prepare update query
        $update_query = "UPDATE profiles SET 
            name = ?, 
            position = ?, 
            department = ?, 
            phone = ?, 
            email = ?, 
            skills = ?, 
            picture = ?,
            is_complete = 1
        WHERE ufvID = ?";

        $stmt = $conn->prepare($update_query);
        $stmt->bind_param("ssssssss", 
            $name, $position, $department, $phone, $email, $skills, $picture, $ufvID
        );

        if ($stmt->execute()) {
            // Redirect to dashboard on successful update
            header('Location: dashboard.php');
            exit();
        } else {
            $error_message = "Error updating profile: " . $stmt->error;
        }
    }
}

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Complete Your Profile - UFV Onboarding</title>
    <link rel="stylesheet" href="styles.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.3/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&display=swap" rel="stylesheet">
    <!-- Include our enhanced stylesheet -->
    <style>
/* Enhanced UFV-Themed Stylesheet */

:root {
    /* UFV Brand Colors */
    --ufv-green: #006633;
    --ufv-gold: #FFCC00;
    --ufv-dark-green: #004d26;
    --ufv-light-green: #e6f2ec;
    --ufv-light-gold: #fff5cc;
    --white: #ffffff;
    --light-gray: #f4f4f4;
    --mid-gray: #dddddd;
    --dark-gray: #444444;
    --black: #222222;
    
    /* Font Families */
    --font-primary: 'Roboto', 'Segoe UI', Arial, sans-serif;
    --font-secondary: 'Georgia', serif;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: var(--font-primary);
}

body {
    background-color: var(--light-gray);
    color: var(--black);
    line-height: 1.6;
}

/* Navbar Styling */
.navbar {
    background: var(--ufv-green);
    color: var(--white);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    position: sticky;
    top: 0;
    z-index: 100;
}

.nav-content {
    max-width: 1200px;
    margin: 0 auto;
    padding: 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.nav-brand {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.nav-brand img {
    height: 50px;
    filter: brightness(1.2);
}

.nav-brand h1 {
    font-size: 1.5rem;
    font-weight: 500;
    letter-spacing: 0.5px;
}

/* Main Content Styling */
main {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem 1rem;
}

/* Profile Form Styling */
.profile-form {
    max-width: 700px;
    margin: 2rem auto;
    padding: 2.5rem;
    background: var(--white);
    border-radius: 12px;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
    border-top: 5px solid var(--ufv-green);
    position: relative;
    overflow: hidden;
}

.profile-form::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 150px;
    height: 150px;
    background-color: var(--ufv-light-green);
    opacity: 0.5;
    border-radius: 0 0 0 100%;
    z-index: 0;
}

.profile-form::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100px;
    height: 100px;
    background-color: var(--ufv-light-gold);
    opacity: 0.3;
    border-radius: 0 100% 0 0;
    z-index: 0;
}

.form-title {
    margin-bottom: 2rem;
    color: var(--ufv-green);
    font-size: 1.8rem;
    font-weight: 600;
}

.form-group {
    margin-bottom: 1.5rem;
    position: relative;
    z-index: 1;
}

.form-group label {
    display: block;
    margin-bottom: 0.7rem;
    font-weight: 600;
    color: var(--dark-gray);
    font-size: 0.95rem;
}

.text-danger {
    color: #e74c3c;
}

.form-group input, 
.form-group textarea {
    width: 100%;
    padding: 0.8rem 1rem;
    border: 1px solid var(--mid-gray);
    border-radius: 6px;
    font-size: 1rem;
    transition: all 0.3s ease;
}

.form-group input:focus, 
.form-group textarea:focus {
    outline: none;
    border-color: var(--ufv-green);
    box-shadow: 0 0 0 3px rgba(0, 102, 51, 0.1);
}

/* Picture Upload Styling */
.picture-upload-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 2rem;
    position: relative;
    z-index: 1;
}

.profile-picture-preview {
    width: 150px;
    height: 150px;
    border-radius: 50%;
    object-fit: cover;
    margin-bottom: 1rem;
    border: 4px solid var(--ufv-light-green);
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;
}

.custom-file-upload {
    display: inline-block;
    padding: 0.6rem 1.2rem;
    background-color: var(--ufv-light-green);
    color: var(--ufv-green);
    border-radius: 6px;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.2s ease;
    border: 1px solid var(--ufv-green);
}

.custom-file-upload:hover {
    background-color: var(--ufv-green);
    color: var(--white);
}

input[type="file"] {
    display: none;
}

/* Button Styling */
.btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.8rem 1.5rem;
    font-size: 1rem;
    font-weight: 600;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.3s ease;
}

.btn-primary {
    background-color: var(--ufv-green);
    color: var(--white);
    width: 100%;
    margin-top: 1rem;
}

.btn-primary:hover {
    background-color: var(--ufv-dark-green);
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

/* Alert Styling */
.alert {
    padding: 1rem;
    margin-bottom: 1.5rem;
    border-radius: 6px;
    position: relative;
    z-index: 1;
}

.alert-danger {
    background-color: #fdeaea;
    color: #e74c3c;
    border-left: 4px solid #e74c3c;
}

/* Form Section Styling */
.form-section {
    border-bottom: 1px solid var(--mid-gray);
    padding-bottom: 1.5rem;
    margin-bottom: 1.5rem;
}

.form-section:last-child {
    border-bottom: none;
}

.form-section-title {
    color: var(--ufv-green);
    margin-bottom: 1rem;
    font-size: 1.1rem;
}

/* Responsive Design */
@media (max-width: 768px) {
    .profile-form {
        padding: 1.5rem;
    }
    
    .nav-brand img {
        height: 40px;
    }
    
    .nav-brand h1 {
        font-size: 1.2rem;
    }
}

@media (max-width: 480px) {
    .profile-form {
        padding: 1.2rem;
    }
    
    .profile-picture-preview {
        width: 120px;
        height: 120px;
    }
}    </style>
</head>
<body>
    <nav class="navbar">
        <div class="nav-content">
            <div class="nav-brand">
                <img src="https://cdn.freelogovectors.net/wp-content/uploads/2020/01/ufv-logo.png" alt="UFV Logo">
                <h1>UFV Student Portal</h1>
            </div>
        </div>
    </nav>

    <main>
        <form class="profile-form" method="POST" enctype="multipart/form-data">
            <h2 class="form-title">Complete Your Profile</h2>
            <br>
            <h3>Note: If you dont upload/re-upload a profile picture, the default image will be used.</h3>
            <br>
            
            <?php if (isset($error_message)): ?>
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i> 
                    <?php echo htmlspecialchars($error_message); ?>
                </div>
            <?php endif; ?>

            <div class="form-section">
                <h3 class="form-section-title">Profile Photo</h3>
                <div class="picture-upload-container">
                    <img id="picturePreview" class="profile-picture-preview" 
                         src="<?php 
                            $pic_path = htmlspecialchars($profile['picture'] ?? '/api/placeholder/200/200');
                            echo $pic_path;
                         ?>" 
                         alt="Profile Picture Preview">
                    <label for="picture" class="custom-file-upload">
                        <i class="fas fa-camera"></i> Choose Photo
                    </label>
                    <input type="file" id="picture" name="picture" accept="image/*" onchange="previewPicture(this)">
                </div>
            </div>

            <div class="form-section">
                <h3 class="form-section-title">Personal Information</h3>
                <div class="form-group">
                    <label for="name">Full Name <span class="text-danger">*</span></label>
                    <input type="text" id="name" name="name" required value="<?php echo htmlspecialchars($profile['name'] ?? ''); ?>" placeholder="Enter your full name">
                </div>

                <div class="form-group">
                    <label for="email">Email Address <span class="text-danger">*</span></label>
                    <input type="email" id="email" name="email" required value="<?php echo htmlspecialchars($profile['email'] ?? ''); ?>" placeholder="Enter your email address">
                </div>

                <div class="form-group">
                    <label for="phone">Phone Number</label>
                    <input type="tel" id="phone" name="phone" value="<?php echo htmlspecialchars($profile['phone'] ?? ''); ?>" placeholder="Enter your phone number">
                </div>
            </div>

            <div class="form-section">
                <h3 class="form-section-title">Position Details</h3>
                <div class="form-group">
                    <label for="position">Position Title <span class="text-danger">*</span></label>
                    <input type="text" id="position" name="position" required value="<?php echo htmlspecialchars($profile['position'] ?? ''); ?>" placeholder="Your job title">
                </div>

                <div class="form-group">
                    <label for="department">Department <span class="text-danger">*</span></label>
                    <input type="text" id="department" name="department" required value="<?php echo htmlspecialchars($profile['department'] ?? ''); ?>" placeholder="Your department">
                </div>

                <div class="form-group">
                    <label for="skills">Skills & Expertise</label>
                    <textarea id="skills" name="skills" rows="4" placeholder="List your key skills and expertise"><?php echo htmlspecialchars($profile['skills'] ?? ''); ?></textarea>
                </div>
            </div>

            <button type="submit" class="btn btn-primary">
                <i class="fas fa-save"></i> Save Profile
            </button>
        </form>
    </main>

    <script>
        function previewPicture(input) {
            const preview = document.getElementById('picturePreview');
            if (input.files && input.files[0]) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    preview.src = e.target.result;
                };
                reader.readAsDataURL(input.files[0]);
            }
        }
    </script>
</body>
</html>