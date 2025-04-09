<?php
// login1.php
session_start();
require_once 'config.php';

$error = '';

if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $ufvID = $_POST['username'];
    $password = $_POST['password'];

    // Prepare SQL to prevent SQL injection
    $query = "SELECT * FROM account WHERE ufvID = ? AND password = ?";
    $stmt = $conn->prepare($query);
    
    if ($stmt === false) {
        error_log("MySQL Prepare Error: " . $conn->error);
        $error = "Database error occurred. Please try again.";
    } else {
        $stmt->bind_param("ss", $ufvID, $password);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows == 1) {
            $user = $result->fetch_assoc();
            $_SESSION['ufvID'] = $user['ufvID'];
            $_SESSION['user_id'] = $user['ufvID']; // Using ufvID as user identifier
            header("Location: directory.php");
            exit();
        } else {
            $error = "Invalid UFV ID or password";
        }
        
        $stmt->close();
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Student Login</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 300px; margin: 0 auto; padding: 20px; }
        .login-form { background-color: #f4f4f4; padding: 20px; border-radius: 5px; }
        input { width: 100%; margin-bottom: 10px; padding: 10px; }
        .error { color: red; }
    </style>
</head>
<body>
    <div class="login-form">
        <h2>Student Portal Login</h2>
        <?php if ($error): ?>
            <p class="error"><?php echo htmlspecialchars($error); ?></p>
        <?php endif; ?>
        <form method="POST">
            <input type="text" name="username" placeholder="UFV ID" required>
            <input type="password" name="password" placeholder="Password" required>
            <button type="submit">Login</button>
        </form>
    </div>
</body>
</html>