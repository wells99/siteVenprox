<?php
declare(strict_types=1);
require __DIR__ . '/_release.php';

venprox_no_store();
venprox_require_read_method();
try {
    $release = venprox_latest_release(__DIR__);
    if ($release === null) {
        venprox_json(['error' => 'download_unavailable', 'message' => 'O download está temporariamente indisponível. Entre em contato com o suporte.'], 503);
    }
    header('Location: ' . rawurlencode($release['file']), true, 302);
    header('Content-Length: 0');
    exit;
} catch (Throwable $error) {
    venprox_json(['error' => 'download_unavailable', 'message' => 'Não foi possível abrir o download. Entre em contato com o suporte.'], 503);
}
