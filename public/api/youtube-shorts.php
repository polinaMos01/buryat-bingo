<?php
/**
 * Buryat Bingo — YouTube Shorts Server Proxy & Cache
 * Fetches vertical Shorts via YouTube Data API v3 (cached 30 min in data/shorts-cache.json)
 * and merges any manual Shorts URLs configured in /admin/.
 * Keeps the YouTube API key private on the server.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=120');

$dataDir = dirname(__DIR__) . '/data';
$contentFile = $dataDir . '/site-content.json';
$secretFile = $dataDir . '/youtube-secret.json';
$cacheFile = $dataDir . '/shorts-cache.json';

if (!file_exists($contentFile)) {
    echo json_encode(['ok' => true, 'videos' => []]);
    exit;
}

$site = json_decode((string)file_get_contents($contentFile), true);
$shorts = is_array($site['shorts'] ?? null) ? $site['shorts'] : [];

if (isset($shorts['enabled']) && $shorts['enabled'] === false) {
    echo json_encode(['ok' => true, 'videos' => []]);
    exit;
}

function extractYoutubeId(string $input): ?string {
    $input = trim($input);
    if ($input === '') return null;
    if (preg_match('/^[A-Za-z0-9_-]{11}$/', $input)) return $input;
    if (preg_match('~(?:youtube\.com/shorts/|youtube\.com/watch\?[^#]*v=|youtu\.be/|youtube\.com/embed/)([A-Za-z0-9_-]{11})~i', $input, $m)) {
        return $m[1];
    }
    return null;
}

function httpGetJson(string $url): ?array {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 6,
            CURLOPT_FOLLOWLOCATION => true,
        ]);
        $body = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($body !== false && $code >= 200 && $code < 300) {
            $decoded = json_decode($body, true);
            return is_array($decoded) ? $decoded : null;
        }
        return null;
    }

    $ctx = stream_context_create(['http' => ['timeout' => 6]]);
    $body = @file_get_contents($url, false, $ctx);
    if ($body === false) return null;
    $decoded = json_decode($body, true);
    return is_array($decoded) ? $decoded : null;
}

$maxItems = max(1, min(12, (int)($shorts['maxItems'] ?? 4)));
$manualUrls = is_array($shorts['manualUrls'] ?? null) ? $shorts['manualUrls'] : [];
$channelInput = trim((string)($shorts['channelOrPlaylist'] ?? ''));

$videos = [];
$seen = [];

foreach ($manualUrls as $entry) {
    $url = is_array($entry) ? ($entry['url'] ?? '') : (string)$entry;
    $title = is_array($entry) ? trim((string)($entry['title'] ?? '')) : '';
    $vid = extractYoutubeId((string)$url);
    if ($vid && !isset($seen[$vid])) {
        $seen[$vid] = true;
        $videos[] = [
            'id' => $vid,
            'title' => $title !== '' ? $title : 'Buryat Bingo Shorts',
            'thumbnail' => "https://i.ytimg.com/vi/{$vid}/oar2.jpg",
            'fallbackThumb' => "https://i.ytimg.com/vi/{$vid}/hqdefault.jpg",
        ];
    }
}

$apiKey = getenv('BURYAT_YOUTUBE_API_KEY') ?: '';
if ($apiKey === '' && file_exists($secretFile)) {
    $secret = json_decode((string)file_get_contents($secretFile), true);
    $apiKey = trim((string)($secret['apiKey'] ?? ''));
}

if ($apiKey !== '' && $channelInput !== '') {
    $cacheKey = md5($channelInput . '|' . $maxItems);
    $apiVideos = null;

    if (file_exists($cacheFile)) {
        $cached = json_decode((string)file_get_contents($cacheFile), true);
        if (is_array($cached) && ($cached['key'] ?? '') === $cacheKey && (time() - (int)($cached['ts'] ?? 0)) < 1800) {
            $apiVideos = is_array($cached['videos'] ?? null) ? $cached['videos'] : [];
        }
    }

    if ($apiVideos === null) {
        $apiVideos = [];
        $playlistId = null;

        if (preg_match('/list=([A-Za-z0-9_-]+)/', $channelInput, $m)) {
            $playlistId = $m[1];
        } elseif (preg_match('/^(PL|UU|UUSH|FL)[A-Za-z0-9_-]+$/', $channelInput)) {
            $playlistId = $channelInput;
        } elseif (preg_match('/(UC[A-Za-z0-9_-]{22})/', $channelInput, $m)) {
            $playlistId = 'UUSH' . substr($m[1], 2);
        } elseif (preg_match('~(?:youtube\.com/@|^@)([A-Za-z0-9_.-]+)~', $channelInput, $m)) {
            $handle = '@' . ltrim($m[1], '@');
            $chUrl = 'https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=' . rawurlencode($handle) . '&key=' . rawurlencode($apiKey);
            $chData = httpGetJson($chUrl);
            $ucId = $chData['items'][0]['id'] ?? null;
            if (is_string($ucId) && strpos($ucId, 'UC') === 0) {
                $playlistId = 'UUSH' . substr($ucId, 2);
            }
        }

        if ($playlistId) {
            $plUrl = 'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId='
                . rawurlencode($playlistId) . '&maxResults=' . $maxItems . '&key=' . rawurlencode($apiKey);
            $plData = httpGetJson($plUrl);

            // If channel has no UUSH Shorts playlist yet, fall back to its uploads playlist (UU...)
            if ((!$plData || empty($plData['items'])) && strpos($playlistId, 'UUSH') === 0) {
                $fallbackPl = 'UU' . substr($playlistId, 4);
                $plUrl = 'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId='
                    . rawurlencode($fallbackPl) . '&maxResults=' . $maxItems . '&key=' . rawurlencode($apiKey);
                $plData = httpGetJson($plUrl);
            }

            foreach (($plData['items'] ?? []) as $item) {
                $vid = $item['contentDetails']['videoId'] ?? ($item['snippet']['resourceId']['videoId'] ?? null);
                if (!is_string($vid) || $vid === '') continue;
                $thumb = $item['snippet']['thumbnails']['maxres']['url']
                    ?? ($item['snippet']['thumbnails']['high']['url'] ?? "https://i.ytimg.com/vi/{$vid}/hqdefault.jpg");
                $apiVideos[] = [
                    'id' => $vid,
                    'title' => (string)($item['snippet']['title'] ?? 'Buryat Bingo Shorts'),
                    'thumbnail' => $thumb,
                    'fallbackThumb' => "https://i.ytimg.com/vi/{$vid}/hqdefault.jpg",
                ];
            }
        }

        @file_put_contents(
            $cacheFile,
            json_encode(['key' => $cacheKey, 'ts' => time(), 'videos' => $apiVideos], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            LOCK_EX
        );
    }

    foreach ($apiVideos as $v) {
        if (!empty($v['id']) && !isset($seen[$v['id']])) {
            $seen[$v['id']] = true;
            $videos[] = $v;
        }
    }
}

$videos = array_slice($videos, 0, max($maxItems, count($manualUrls)));

echo json_encode(['ok' => true, 'videos' => $videos], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
