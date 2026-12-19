<?php
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    exit;
}

function venprox_parse_filename(string $name): ?array
{
    if (!preg_match('/\AVenprox-((?:0|[1-9][0-9]{0,5})\.(?:0|[1-9][0-9]{0,5})\.(?:0|[1-9][0-9]{0,5}))-([0-9]{4})([0-9]{2})([0-9]{2})\.exe\z/D', $name, $match)) {
        return null;
    }
    if ((int) $match[2] < 2000 || !checkdate((int) $match[3], (int) $match[4], (int) $match[2])) {
        return null;
    }
    return ['file' => $name, 'version' => $match[1], 'date' => $match[2] . '-' . $match[3] . '-' . $match[4]];
}

function venprox_is_executable(string $path, int $bytes): bool
{
    if ($bytes < 68) {
        return false;
    }
    $handle = @fopen($path, 'rb');
    if ($handle === false) {
        return false;
    }
    try {
        $header = fread($handle, 64);
        if (strlen($header) !== 64 || substr($header, 0, 2) !== 'MZ') {
            return false;
        }
        $offset = unpack('Voffset', substr($header, 60, 4))['offset'];
        if ($offset < 64 || $offset > $bytes - 4 || fseek($handle, $offset) !== 0) {
            return false;
        }
        return fread($handle, 4) === "PE\0\0";
    } finally {
        fclose($handle);
    }
}

function venprox_latest_release(string $directory): ?array
{
    $root = realpath($directory);
    if ($root === false) {
        return null;
    }
    $latest = null;
    foreach (new DirectoryIterator($root) as $entry) {
        if ($entry->isDot() || $entry->isLink() || !$entry->isFile() || !$entry->isReadable()) {
            continue;
        }
        $release = venprox_parse_filename($entry->getFilename());
        if ($release === null) {
            continue;
        }
        $path = $entry->getRealPath();
        if ($path === false || dirname($path) !== $root) {
            continue;
        }
        $bytes = $entry->getSize();
        if (!venprox_is_executable($path, $bytes)) {
            continue;
        }
        $release['path'] = $path;
        $release['bytes'] = $bytes;
        $release['mtime'] = $entry->getMTime();
        $release['ctime'] = $entry->getCTime();
        if ($latest === null || version_compare($release['version'], $latest['version'], '>') ||
            (version_compare($release['version'], $latest['version'], '==') && $release['date'] > $latest['date'])) {
            $latest = $release;
        }
    }
    return $latest;
}

function venprox_release_metadata(array $release): array
{
    $fingerprint = hash('sha256', json_encode([$release['path'], $release['bytes'], $release['mtime'], $release['ctime']], JSON_THROW_ON_ERROR));
    $cache = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'venprox-release-' . $fingerprint . '.json';
    $saved = !is_link($cache) && is_file($cache) ? json_decode((string) @file_get_contents($cache), true) : null;
    $digest = is_array($saved) && ($saved['key'] ?? '') === $fingerprint && is_string($saved['sha256'] ?? null) && preg_match('/\A[a-f0-9]{64}\z/', $saved['sha256']) ? $saved['sha256'] : null;
    if ($digest === null) {
        $digest = hash_file('sha256', $release['path']);
        clearstatcache(true, $release['path']);
        if ($digest === false || filesize($release['path']) !== $release['bytes'] || filemtime($release['path']) !== $release['mtime'] || filectime($release['path']) !== $release['ctime']) {
            throw new RuntimeException('Release changed during verification');
        }
        $temporary = @tempnam(sys_get_temp_dir(), 'venprox-release-');
        if ($temporary !== false) {
            @chmod($temporary, 0600);
            if (@file_put_contents($temporary, json_encode(['key' => $fingerprint, 'sha256' => $digest], JSON_THROW_ON_ERROR)) !== false && !is_link($cache)) {
                @rename($temporary, $cache);
            }
            if (is_file($temporary)) {
                @unlink($temporary);
            }
        }
    }
    return ['file' => $release['file'], 'version' => $release['version'], 'date' => $release['date'], 'bytes' => $release['bytes'], 'sha256' => $digest];
}

function venprox_no_store(): void
{
    header('Cache-Control: no-store, max-age=0, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');
    header('X-Content-Type-Options: nosniff');
}

function venprox_json(array $data, int $status = 200): void
{
    venprox_no_store();
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }
    exit;
}

function venprox_require_read_method(): void
{
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
        header('Allow: GET, HEAD');
        venprox_json(['error' => 'method_not_allowed'], 405);
    }
}
