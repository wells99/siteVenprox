<?php
declare(strict_types=1);
require __DIR__ . '/_release.php';

venprox_require_read_method();
try {
    $release = venprox_latest_release(__DIR__);
    if ($release === null) {
        venprox_json(['error' => 'download_unavailable', 'message' => 'O download está temporariamente indisponível. Entre em contato com o suporte.'], 503);
    }
    venprox_json(venprox_release_metadata($release));
} catch (Throwable $error) {
    venprox_json(['error' => 'download_unavailable', 'message' => 'Não foi possível consultar o instalador. Tente novamente ou fale com o suporte.'], 503);
}
