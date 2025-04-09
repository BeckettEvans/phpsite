<?php
// message.php
session_start();
require_once 'config.php';

// Check if user is logged in
if (!isset($_SESSION['ufvID'])) {
    header("Location: login1.php");
    exit();
}

$sender_ufvID = $_SESSION['ufvID'];

// Check if recipient ID is passed
if (!isset($_GET['recipient_id'])) {
    die("No recipient specified");
}

$recipient_id = intval($_GET['recipient_id']);

// Fetch recipient details from profiles
$recipient_query = $conn->prepare("SELECT * FROM profiles WHERE id = ?");
$recipient_query->bind_param("i", $recipient_id);
$recipient_query->execute();
$recipient_result = $recipient_query->get_result();
$recipient = $recipient_result->fetch_assoc();

if (!$recipient) {
    die("Recipient not found");
}

// Get recipient's ufvID
$recipient_ufvID = $recipient['ufvID'];

// Handle message sending with file upload
if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $message_text = trim($_POST['message']);
    $file_path = '';

    // File upload handling
    if (!empty($_FILES['file']['name'])) {
        $target_dir = "uploads/";
        $file_name = basename($_FILES['file']['name']);
        $file_path = $target_dir . uniqid() . "_" . $file_name;
        $file_type = strtolower(pathinfo($file_name, PATHINFO_EXTENSION));
        
        // Allowed file types (can be adjusted as needed)
        $allowed_types = ['jpg', 'png', 'pdf', 'docx', 'xlsx', 'txt'];
        
        if (in_array($file_type, $allowed_types)) {
            if (move_uploaded_file($_FILES['file']['tmp_name'], $file_path)) {
                // File uploaded successfully
            } else {
                $upload_error = "Error uploading file.";
                $file_path = '';
            }
        } else {
            $upload_error = "Invalid file type. Allowed types: " . implode(", ", $allowed_types);
            $file_path = '';
        }
    }

    // Insert message into the database
    if (!empty($message_text) || !empty($file_path)) {
        $insert_query = $conn->prepare("INSERT INTO messages (sender_id, recipient_id, message_text, file, sent_at) VALUES (?, ?, ?, ?, NOW())");
        $insert_query->bind_param("ssss", $sender_ufvID, $recipient_ufvID, $message_text, $file_path);

        if (!$insert_query->execute()) {
            error_log("Message send error: " . $insert_query->error);
            $send_error = "Failed to send message: " . $insert_query->error;
        } else {
            // Redirect to prevent form resubmission
            header("Location: message.php?recipient_id=" . $recipient_id);
            exit();
        }
    }
}

// Fetch messages between current user and recipient
$messages_query = $conn->prepare("
    SELECT m.*, 
           sp.name AS sender_name, 
           rp.name AS recipient_name
    FROM messages m
    JOIN profiles sp ON m.sender_id = sp.ufvID
    JOIN profiles rp ON m.recipient_id = rp.ufvID
    WHERE (m.sender_id = ? AND m.recipient_id = ?) 
       OR (m.sender_id = ? AND m.recipient_id = ?)
    ORDER BY m.sent_at
");
$messages_query->bind_param("ssss", $sender_ufvID, $recipient_ufvID, $recipient_ufvID, $sender_ufvID);
$messages_query->execute();
$messages_result = $messages_query->get_result();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Chat with <?php echo htmlspecialchars($recipient['name']); ?></title>
    <style>
        /* Global Styles */
        html, body {
            height: 100%;
            margin: 0;
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            background-color: #f9f9f9;
        }
        /* Back Button */
        .back-link {
            position: absolute;
            top: 20px;
            left: 20px;
            text-decoration: none;
            color: #fff;
            background-color: #4CAF50;
            padding: 10px 15px;
            border-radius: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
            z-index: 1000;
        }
        /* Chat Container */
        .chat-container {
            height: 100vh;
            display: flex;
            flex-direction: column;
            max-width: 600px;
            width: 100%;
            margin: 0 auto;
            background: #fff;
            border-radius: 10px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        /* Chat Header */
        .chat-header {
            background-color: #4CAF50;
            color: #fff;
            padding: 15px 20px;
        }
        .chat-header h2 {
            margin: 0;
            font-size: 1.25em;
            font-weight: 500;
        }
        /* Messages Area */
        .messages {
            flex-grow: 1;
            padding: 15px;
            overflow-y: auto;
            background-color: #e5ddd5;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .message {
            padding: 10px 15px;
            border-radius: 20px;
            position: relative;
            max-width: 70%;
            line-height: 1.4;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        /* Sent Messages */
        .sent {
            background-color: #dcf8c6;
            align-self: flex-end;
            border-bottom-right-radius: 5px;
        }
        /* Received Messages */
        .received {
            background-color: #fff;
            align-self: flex-start;
            border-bottom-left-radius: 5px;
        }
        .message-time {
            font-size: 0.75em;
            color: #555;
            margin-top: 5px;
            text-align: right;
        }
        /* File Link */
        .file-link {
            display: inline-block;
            margin-top: 5px;
            color: #2196F3;
            text-decoration: none;
        }
        .file-link:hover {
            text-decoration: underline;
        }
        /* Message Input */
        .message-input {
            display: flex;
            flex-direction: column;
            padding: 15px;
            background-color: #f0f0f0;
            border-top: 1px solid #ddd;
        }
        .input-row {
            display: flex;
            gap: 10px;
        }
        .message-input input[type="text"] {
            flex-grow: 1;
            padding: 10px 15px;
            border: 1px solid #ccc;
            border-radius: 20px;
            font-size: 1em;
            outline: none;
        }
        .message-input button {
            padding: 10px 20px;
            background-color: #4CAF50;
            border: none;
            border-radius: 20px;
            color: #fff;
            font-size: 1em;
            cursor: pointer;
            transition: background-color 0.2s ease;
        }
        .message-input button:hover {
            background-color: #43a047;
        }
        .file-input {
            margin-top: 10px;
        }
        /* Error Message */
        .error {
            color: #d8000c;
            background-color: #ffbaba;
            padding: 10px;
            margin: 10px;
            border-radius: 5px;
        }
    </style>
</head>
<body>
    <a href="directory.php" class="back-link">← Back to Directory</a>

    <?php if (isset($send_error)): ?>
        <div class="error"><?php echo htmlspecialchars($send_error); ?></div>
    <?php endif; ?>
    <?php if (isset($upload_error)): ?>
        <div class="error"><?php echo htmlspecialchars($upload_error); ?></div>
    <?php endif; ?>

    <div class="chat-container">
        <div class="chat-header">
            <h2>Chat with <?php echo htmlspecialchars($recipient['name']); ?></h2>
        </div>

        <div class="messages">
            <?php if ($messages_result && $messages_result->num_rows > 0): ?>
                <?php while ($message = $messages_result->fetch_assoc()): ?>
                    <div class="message <?php echo ($message['sender_id'] === $sender_ufvID) ? 'sent' : 'received'; ?>">
                        <?php if (!empty($message['message_text'])): ?>
                            <?php echo htmlspecialchars($message['message_text']); ?>
                        <?php endif; ?>
                        
                        <?php if (!empty($message['file'])): ?>
                            <br>
                            <a class="file-link" href="<?php echo htmlspecialchars($message['file']); ?>" target="_blank">
                                📎 View File
                            </a>
                        <?php endif; ?>

                        <div class="message-time">
                            <?php echo date('M d, H:i', strtotime($message['sent_at'])); ?>
                        </div>
                    </div>
                <?php endwhile; ?>
            <?php else: ?>
                <div style="text-align: center; padding: 20px; color: #888;">
                    No messages yet. Start the conversation!
                </div>
            <?php endif; ?>
        </div>

        <!-- Message and File Input Form -->
        <form method="POST" enctype="multipart/form-data" class="message-input">
            <div class="input-row">
                <input type="text" name="message" placeholder="Type a message..." maxlength="500">
                <button type="submit">Send</button>
            </div>
            <input type="file" name="file" class="file-input">
        </form>
    </div>

    <script>
        // Auto-scroll to the bottom of messages
        window.onload = function() {
            var messagesDiv = document.querySelector('.messages');
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
        }
    </script>
</body>
</html>
