<?php
/**
 * WHM / cPanel External Media Upload Receiver for Crown Indian Cuisine
 *
 * Deploy this single file to your cPanel account (for example:
 *   /home/<cpanel_user>/public_html/media-upload.php
 * or on a dedicated subdomain like https://media.yourdomain.com/upload.php).
 *
 * Required setup:
 * 1. Set $UPLOAD_SECRET below (or set WHM_UPLOAD_SECRET in .htaccess SetEnv)
 *    to match STORAGE_HTTP_SECRET in your Next.js .env.local.
 * 2. Set $PUBLIC_BASE_URL to the public URL of the folder containing this script
 *    (e.g. "https://media.yourdomain.com/uploads" or "https://yourdomain.com/uploads").
 * 3. Ensure the "uploads" directory next to this script is writable by PHP (0755).
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    echo json_encode(['ok' => true, 'service' => 'whm-media-upload']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

// ---------------------------------------------------------------------------
// Configuration (EDIT THESE TWO VALUES BEFORE DEPLOYING TO WHM/cPanel)
// ---------------------------------------------------------------------------
$UPLOAD_SECRET = getenv('WHM_UPLOAD_SECRET') ?: 'REPLACE_WITH_LONG_RANDOM_SECRET';
$PUBLIC_BASE_URL = getenv('WHM_PUBLIC_BASE_URL') ?: '';
$MAX_BYTES = 10 * 1024 * 1024; // 10 MB

if ($UPLOAD_SECRET === '' || $UPLOAD_SECRET === 'REPLACE_WITH_LONG_RANDOM_SECRET') {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Upload secret is not configured on WHM server.']);
    exit;
}

// Read secret from X-Upload-Secret or Authorization: Bearer <token>
$providedSecret = $_SERVER['HTTP_X_UPLOAD_SECRET'] ?? '';
if ($providedSecret === '' && isset($_SERVER['HTTP_AUTHORIZATION'])) {
    if (preg_match('/^Bearer\s+(.+)$/i', trim($_SERVER['HTTP_AUTHORIZATION']), $m)) {
        $providedSecret = trim($m[1]);
    }
}

if (!hash_equals($UPLOAD_SECRET, $providedSecret)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'Unauthorized']);
    exit;
}

if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'No file uploaded.']);
    exit;
}

$file = $_FILES['file'];
if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Upload error code: ' . ($file['error'] ?? -1)]);
    exit;
}

if (($file['size'] ?? 0) <= 0 || $file['size'] > $MAX_BYTES) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'File size invalid or exceeds 10 MB limit.']);
    exit;
}

$ext = strtolower(pathinfo((string)$file['name'], PATHINFO_EXTENSION));
$allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'];
if (!in_array($ext, $allowedExt, true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Unsupported file extension.']);
    exit;
}

// Optional MIME inspection via fileinfo
if (function_exists('finfo_open')) {
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    if ($finfo !== false) {
        $mime = (string)finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);
        $allowedMimes = [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/gif',
            'image/svg+xml',
            'text/plain', // some servers report SVG without XML prolog as text/plain
            'text/html',
        ];
        if ($mime !== '' && !in_array($mime, $allowedMimes, true)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Invalid MIME type: ' . $mime]);
            exit;
        }
    }
}

// Validate folder (YYYY/MM)
$folder = isset($_POST['folder']) ? trim((string)$_POST['folder']) : date('Y/m');
if (!preg_match('/^\d{4}\/\d{2}$/', $folder)) {
    $folder = date('Y/m');
}

// Sanitize target filename
$requestedName = isset($_POST['filename']) ? trim((string)$_POST['filename']) : (string)$file['name'];
$base = pathinfo($requestedName, PATHINFO_FILENAME);
$base = strtolower((string)preg_replace('/[^a-zA-Z0-9-]+/', '-', $base));
$base = trim($base, '-');
if ($base === '') {
    $base = 'image';
}
$finalName = $base . '.' . $ext;
if (!isset($_POST['filename']) || $_POST['filename'] === '') {
    $finalName = $base . '-' . time() . '.' . $ext;
}

$targetDir = __DIR__ . '/uploads/' . $folder;
if (!is_dir($targetDir) && !mkdir($targetDir, 0755, true) && !is_dir($targetDir)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Failed to create upload directory.']);
    exit;
}

$targetPath = $targetDir . '/' . $finalName;
if (file_exists($targetPath)) {
    $finalName = $base . '-' . time() . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
    $targetPath = $targetDir . '/' . $finalName;
}

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Failed to save uploaded file.']);
    exit;
}

@chmod($targetPath, 0644);

$relPath = $folder . '/' . $finalName;
if ($PUBLIC_BASE_URL !== '') {
    $url = rtrim($PUBLIC_BASE_URL, '/') . '/' . $relPath;
} else {
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
    $url = $scheme . '://' . $host . $scriptDir . '/uploads/' . $relPath;
}

echo json_encode([
    'ok' => true,
    'url' => $url,
    'path' => $relPath,
]);
