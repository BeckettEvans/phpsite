<?php
session_start();
require_once 'config.php';

// Initialize variables for user feedback
$message = "";

// Handle form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $ufvID = $_POST['ufvID'];
    $password = $_POST['password'];

    if (isset($_POST['login'])) {
        // Handle login with prepared statement
        $query = $conn->prepare("SELECT * FROM account WHERE ufvID=? AND password=?");
        $query->bind_param("ss", $ufvID, $password);
        $query->execute();
        $result = $query->get_result();

        if ($result->num_rows > 0) {
            $_SESSION['ufvID'] = $ufvID; // Store ufvID in session
            header("Location: dashboard.php");
            exit;
        } else {
            $message = "Invalid UFV ID or password.";
        }
    } elseif (isset($_POST['register'])) {
        // Handle registration with prepared statement
        $checkQuery = $conn->prepare("SELECT * FROM account WHERE ufvID=?");
        $checkQuery->bind_param("s", $ufvID);
        $checkQuery->execute();
        $checkResult = $checkQuery->get_result();

        if ($checkResult->num_rows > 0) {
            $message = "UFV ID already exists. Please log in.";
        } else {
            $insertQuery = $conn->prepare("INSERT INTO account (ufvID, password) VALUES (?, ?)");
            $insertQuery->bind_param("ss", $ufvID, $password);
            
            if ($insertQuery->execute()) {
                $message = "Account created successfully! Please log in.";
            } else {
                $message = "Registration failed: " . $conn->error;
            }
        }
    }
}

// Close connection
$conn->close();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>UFV - Onboarding Portal</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css" rel="stylesheet">
    <style>
        body {
            background-color: #F0F4F8;
            font-family: 'Inter', sans-serif;
        }
        .bg-pattern {
            background-image: linear-gradient(135deg, rgba(0, 124, 186, 0.05), rgba(0, 95, 139, 0.03));
        }
        .login-card:hover {
            transform: translateY(-10px);
            box-shadow: 0 20px 40px rgba(0, 124, 186, 0.15);
        }
    </style>
</head>
<body class="min-h-screen flex items-center justify-center relative overflow-hidden p-4 bg-pattern">
    <div class="bg-pattern"></div>
    <div class="w-full max-w-md z-10">
        <div class="bg-white rounded-2xl login-card overflow-hidden shadow-ufv-card relative p-8 border-t-4 border-blue-600">
            <div class="flex justify-center mb-6">
                <img src="https://th.bing.com/th/id/OIP.VV5vBb4e-IB5UUAjp50z4wHaHa" alt="UFV Logo" class="w-32 h-32">
            </div>
            <h1 id="formTitle" class="text-4xl font-bold text-center">UFV Onboarding</h1>
            <p id="formDescription" class="text-center text-gray-600">
                <?php echo isset($_GET['action']) && $_GET['action'] === 'register' ? "Sign up to start your onboarding process" : "Log in to access your onboarding dashboard"; ?>
            </p>
            <form action="" method="POST" class="mt-6">
                <div class="relative mb-4">
                    <input type="text" name="ufvID" placeholder="UFV ID" required class="w-full py-3 pl-10 border rounded-lg focus:ring-2 focus:ring-blue-400">
                    <i class="fas fa-user input-icon absolute left-3 top-1/2 transform -translate-y-1/2"></i>
                </div>
                <div class="relative mb-4">
                    <input type="password" name="password" placeholder="Password" required class="w-full py-3 pl-10 border rounded-lg focus:ring-2 focus:ring-blue-400">
                    <i class="fas fa-lock input-icon absolute left-3 top-1/2 transform -translate-y-1/2"></i>
                </div>
                <button type="submit" name="<?php echo isset($_GET['action']) && $_GET['action'] === 'register' ? "register" : "login"; ?>" class="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    <?php echo isset($_GET['action']) && $_GET['action'] === 'register' ? "Register" : "Login"; ?>
                </button>
            </form>
            <div class="mt-4 text-center">
                <p>
                    <?php if (isset($_GET['action']) && $_GET['action'] === 'register') { ?>
                        Already have an account? <a href="login.php" class="text-blue-600 hover:underline">Log in</a>
                    <?php } else { ?>
                        Don't have an account? <a href="login.php?action=register" class="text-blue-600 hover:underline">Register</a>
                    <?php } ?>
                </p>
            </div>
            <?php if ($message) { ?>
                <div class="mt-4 text-center text-red-500"><?php echo $message; ?></div>
            <?php } ?>
        </div>
    </div>
</body>
</html>