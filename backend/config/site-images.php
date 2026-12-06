<?php

$manifest = __DIR__.'/static-images.json';

return is_file($manifest) ? json_decode(file_get_contents($manifest), true, flags: JSON_THROW_ON_ERROR) : [];
