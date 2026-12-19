<?php
declare(strict_types=1);
require __DIR__ . '/../src/php/_release.php';

if (($argv[1] ?? '') === 'parse') {
    $names = json_decode($argv[2], true, 512, JSON_THROW_ON_ERROR);
    echo json_encode(array_map('venprox_parse_filename', $names), JSON_THROW_ON_ERROR);
    exit;
}
$release = venprox_latest_release($argv[1]);
echo json_encode($release === null ? null : venprox_release_metadata($release), JSON_THROW_ON_ERROR);
