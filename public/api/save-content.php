<?php
/**
 * Buryat Bingo — Self-hosted Admin Auth & Save Endpoint
 * Works out-of-the-box on any standard web hosting with PHP 7.4+ (Hostinger, GoDaddy, Bluehost, Beget, Reg.ru, Timeweb, VPS).
 *
 * SECURITY: Change the default login and password below (or set env vars
 * BURYAT_ADMIN_LOGIN / BURYAT_ADMIN_PASSWORD) before launching on your production domain!
 */

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$expectedLogin = getenv('BURYAT_ADMIN_LOGIN') ?: 'admin';
$expectedPassword = getenv('BURYAT_ADMIN_PASSWORD') ?: 'buryat2026';

$raw = file_get_contents('php://input');
$payload = json_decode($raw, true);

if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON payload']);
    exit;
}

$login = isset($payload['login']) ? trim((string)$payload['login']) : '';
$password = isset($payload['password']) ? (string)$payload['password'] : '';

if (!hash_equals($expectedLogin, $login) || !hash_equals($expectedPassword, $password)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'Неверный логин или пароль']);
    exit;
}

$action = isset($payload['action']) ? (string)$payload['action'] : 'save';

if ($action === 'login') {
    echo json_encode(['ok' => true, 'message' => 'Вход выполнен']);
    exit;
}

$data = $payload['data'] ?? null;
if (!is_array($data) || !isset($data['seo'], $data['pricing'], $data['hero'])) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Некорректная структура данных site-content.json']);
    exit;
}

$dataDir = dirname(__DIR__) . '/data';
$secretFile = $dataDir . '/youtube-secret.json';
$cacheFile = $dataDir . '/shorts-cache.json';

// Handle YouTube Data API v3 key separately in server-only youtube-secret.json (never exposed in site-content.json)
if (!empty($payload['clearYoutubeApiKey'])) {
    if (file_exists($secretFile)) {
        @unlink($secretFile);
    }
} elseif (isset($payload['youtubeApiKey']) && trim((string)$payload['youtubeApiKey']) !== '') {
    $secretJson = json_encode(['apiKey' => trim((string)$payload['youtubeApiKey'])], JSON_PRETTY_PRINT) . "\n";
    @file_put_contents($secretFile, $secretJson, LOCK_EX);
}

if (isset($data['shorts']) && is_array($data['shorts'])) {
    $data['shorts']['hasApiKey'] = file_exists($secretFile);
}

// Clear cached YouTube Shorts on save so updated channel/count applies immediately
if (file_exists($cacheFile)) {
    @unlink($cacheFile);
}

$targetFile = $dataDir . '/site-content.json';
$encoded = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";

if ($encoded === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Failed to encode JSON']);
    exit;
}

$tmpFile = $targetFile . '.tmp';
if (file_put_contents($tmpFile, $encoded, LOCK_EX) === false || !rename($tmpFile, $targetFile)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Не удалось записать файл data/site-content.json. Проверьте права на папку data/ (chmod 755/775).']);
    exit;
}

echo json_encode([
    'ok' => true,
    'hasApiKey' => file_exists($secretFile),
    'message' => 'Изменения сохранены на сайте!'
]);
