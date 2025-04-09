<?php
// directory.php
session_start();
require_once 'config.php';

// Check if user is logged in
if (!isset($_SESSION['ufvID'])) {
    header("Location: login1.php");
    exit();
}

// Fetch logged-in user's profile
$current_user_ufvID = $_SESSION['ufvID'];
$current_user_query = "SELECT * FROM profiles WHERE ufvID = ?";
$current_user_stmt = $conn->prepare($current_user_query);
$current_user_stmt->bind_param("s", $current_user_ufvID);
$current_user_stmt->execute();
$current_user_result = $current_user_stmt->get_result();
$current_user = $current_user_result->fetch_assoc();

// Fetch all student profiles (excluding current user)
$query = "SELECT id, ufvID, name, position, department, email FROM profiles WHERE name IS NOT NULL AND ufvID != ?";
$stmt = $conn->prepare($query);
$stmt->bind_param("s", $current_user_ufvID);
$stmt->execute();
$result = $stmt->get_result();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Student Directory</title>
    <style>
 /* General Page Styles */
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap');

body {
    font-family: 'Poppins', sans-serif;
    background: linear-gradient(to right, #4caf50, #a8e063);
    margin: 0;
    padding: 0;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
}

/* Main Container */
.container {
    width: 95%;
    max-width: 1200px;
    background: rgba(255, 255, 255, 0.9);
    padding: 25px;
    border-radius: 16px;
    backdrop-filter: blur(12px);
    box-shadow: 0 12px 25px rgba(0, 0, 0, 0.15);
    animation: fadeIn 0.6s ease-in-out;
}

/* User Info */
.user-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background-color: #e8f5e9;
    padding: 12px 20px;
    border-radius: 8px;
    border-left: 5px solid #4caf50;
    margin-bottom: 20px;
}

.user-info strong {
    font-size: 16px;
    color: #333;
}

.logout {
    text-decoration: none;
    color: #f44336;
    font-weight: bold;
    padding: 8px 14px;
    border-radius: 8px;
    background-color: #ffebee;
    transition: background-color 0.3s ease, color 0.3s ease;
}

.logout:hover {
    background-color: #f44336;
    color: #fff;
    box-shadow: 0 5px 15px rgba(244, 67, 54, 0.3);
}

/* Title */
h1 {
    text-align: center;
    color: #2e7d32;
    margin-bottom: 20px;
}

/* Navigation Bar */
.navbar {
    background: #4caf50;
    padding: 10px 20px;
    border-radius: 8px;
    margin-bottom: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.navbar a {
    text-decoration: none;
    color: white;
    margin: 0 12px;
    font-weight: bold;
    padding: 8px 14px;
    border-radius: 8px;
    transition: background-color 0.3s ease;
}

.navbar a:hover {
    background-color: #388e3c;
}

/* Search Bar */
.search-bar {
    width: 100%;
    padding: 12px;
    margin-bottom: 20px;
    border: 1px solid #ccc;
    border-radius: 8px;
    outline: none;
    font-size: 16px;
}

/* Table Styles */
table {
    width: 100%;
    border-collapse: collapse;
    border-radius: 12px;
    overflow: hidden;
    background: #fff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* Sticky Header */
thead {
    position: sticky;
    top: 0;
    background-color: #4caf50;
    color: #fff;
    z-index: 1;
}

th, td {
    padding: 12px 15px;
    text-align: left;
}

th {
    background-color: #4caf50;
    color: #fff;
    font-weight: bold;
    text-transform: uppercase;
}

/* Table Rows */
tr:nth-child(even) {
    background-color: #f9f9f9;
}

tr:hover {
    background-color: #e8f5e9;
    cursor: pointer;
    transition: background-color 0.3s ease;
}

/* Action Button */
.action-btn {
    text-decoration: none;
    background-color: #4caf50;
    color: white;
    padding: 8px 14px;
    border-radius: 8px;
    transition: background-color 0.3s ease, transform 0.2s ease;
}

.action-btn:hover {
    background-color: #388e3c;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

/* Fade-in Animation */
@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(-20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

    </style>
</head>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Student Directory</title>
    <link rel="stylesheet" type="text/css" href="styles.css">
</head>
<body>
    <div class="container">
        <!-- User Info -->
        <div class="user-info">
            <strong>Logged in as:</strong> <?php echo htmlspecialchars($current_user['name']); ?> 
            (<?php echo htmlspecialchars($current_user['ufvID']); ?>)
            <a href="logout.php" class="logout">Logout</a>
        </div>
        
        <!-- Title -->
        <h1>Student Directory</h1>
        
        <!-- Search Bar -->
        <input type="text" class="search-bar" id="searchInput" onkeyup="searchTable()" placeholder="Search for names, positions, etc...">
        
        <!-- Table -->
        <table id="studentTable">
            <thead>
                <tr>
                    <th>Name</th>
                    <th>UFV ID</th>
                    <th>Position</th>
                    <th>Department</th>
                    <th>Email</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                <?php while ($student = $result->fetch_assoc()): ?>
                <tr>
                    <td><?php echo htmlspecialchars($student['name']); ?></td>
                    <td><?php echo htmlspecialchars($student['ufvID']); ?></td>
                    <td><?php echo htmlspecialchars($student['position']); ?></td>
                    <td><?php echo htmlspecialchars($student['department']); ?></td>
                    <td><?php echo htmlspecialchars($student['email']); ?></td>
                    <td>
                        <a href="message.php?recipient_id=<?php echo $student['id']; ?>" class="action-btn">Message</a>
                    </td>
                </tr>
                <?php endwhile; ?>
            </tbody>
        </table>
    </div>
    
    <script>
        function searchTable() {
            const input = document.getElementById('searchInput').value.toLowerCase();
            const rows = document.querySelectorAll('#studentTable tbody tr');
            
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                let match = false;
                
                cells.forEach(cell => {
                    if (cell.innerText.toLowerCase().includes(input)) {
                        match = true;
                    }
                });
                
                row.style.display = match ? '' : 'none';
            });
        }
    </script>
</body>
</html>