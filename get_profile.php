<?php
session_start();
require_once 'config.php';

// Prevent direct access
if (!isset($_SESSION['ufvID'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Not authenticated']);
    exit();
}

// Function to create profiles table if not exists
function createProfilesTable($conn) {
    $table_check_query = "SHOW TABLES LIKE 'profiles'";
    $table_check_result = $conn->query($table_check_query);

    if ($table_check_result->num_rows == 0) {
        $create_table_query = "CREATE TABLE profiles (
            id INT AUTO_INCREMENT PRIMARY KEY,
            ufvID VARCHAR(50) UNIQUE NOT NULL,
            name VARCHAR(100),
            position VARCHAR(100),
            department VARCHAR(100),
            phone VARCHAR(20),
            email VARCHAR(100),
            skills TEXT,
            picture VARCHAR(255) DEFAULT '/api/placeholder/120/120',
            is_complete BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )";
        
        if (!$conn->query($create_table_query)) {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to create profiles table', 'details' => $conn->error]);
            exit();
        }
    }
}

// Create table if not exists
createProfilesTable($conn);

// Sanitize and validate user input
$ufvID = $conn->real_escape_string($_SESSION['ufvID']);

// Check if profile exists, if not create a default one
$query = "INSERT IGNORE INTO profiles (ufvID, is_complete) VALUES ('$ufvID', FALSE)";
$conn->query($query);

// Fetch the most up-to-date profile
$query = "SELECT * FROM profiles WHERE ufvID = '$ufvID'";
$result = $conn->query($query);

if (!$result) {
    http_response_code(500);
    echo json_encode(['error' => 'Database query failed', 'details' => $conn->error]);
    exit();
}

$profile = $result->fetch_assoc();

// Determine profile completeness
$requiredFields = ['name', 'position', 'department', 'email'];
$isComplete = true;
foreach ($requiredFields as $field) {
    if (empty($profile[$field])) {
        $isComplete = false;
        break;
    }
}

// Update is_complete status if changed
if ($profile['is_complete'] != $isComplete) {
    $update_query = "UPDATE profiles SET is_complete = ? WHERE ufvID = ?";
    $stmt = $conn->prepare($update_query);
    $stmt->bind_param("is", $isComplete, $ufvID);
    $stmt->execute();
}

// Ensure picture path is valid
$picture = $profile['picture'] ?? '/api/placeholder/120/120';

// Debug logging (remove in production)
error_log('Profile Picture Path: ' . $picture);

// Validate picture path
if (!empty($picture) && $picture !== '/api/placeholder/120/120') {
    // Check if file exists
    if (!file_exists($_SERVER['DOCUMENT_ROOT'] . $picture)) {
        error_log('Picture file not found: ' . $_SERVER['DOCUMENT_ROOT'] . $picture);
        $picture = '/api/placeholder/120/120';
    }
}

// Return profile data
header('Content-Type: application/json');
echo json_encode([
    'name' => $profile['name'] ?? null,
    'position' => $profile['position'] ?? null,
    'department' => $profile['department'] ?? null,
    'phone' => $profile['phone'] ?? null,
    'email' => $profile['email'] ?? null,
    'skills' => $profile['skills'] ?? null,
    'picture' => $picture,
    'is_complete' => $isComplete
]);
exit();
?>