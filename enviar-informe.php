<?php
// Receives the simulator's report form (index.html, #descargar) and the meeting request (tipo=reunion,
// the dialog under the questions) and emails each lead to Nuberu.
// Needs PHP with mail() configured on the server; change $to or $from here if needed.
header('Content-Type: application/json; charset=utf-8');

$to = 'info@nuberutec.com';
$from = 'no-reply@nuberutec.com';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false]);
    exit;
}

// one line of plain text: no tags, no line breaks (they would let a sender add mail headers)
function field(string $name, int $max = 200): string {
    $value = trim(strip_tags((string) ($_POST[$name] ?? '')));
    $value = preg_replace('/[\r\n]+/', ' ', $value);
    return mb_substr($value, 0, $max);
}

// the hidden "web" field is filled only by bots: answer as if sent and drop it
if (field('web') !== '') {
    echo json_encode(['ok' => true]);
    exit;
}

$tipo = field('tipo') === 'reunion' ? 'reunion' : 'informe';
$nombre = field('nombre');
$empresa = field('empresa');
$telefono = field('telefono', 40);
$email = filter_var(field('email'), FILTER_VALIDATE_EMAIL);
$simulacion = field('simulacion', 2000);
$novedades = field('novedades') === 'si' ? 'Sí' : 'No';
$franja = field('franja', 20);
$auditoria = field('auditoria') === 'si' ? 'Sí' : 'No';

// both need a phone to call back and an email
$complete = $tipo === 'reunion'
    ? ($nombre !== '' && $empresa !== '' && $telefono !== '' && $email)
    : ($nombre !== '' && $empresa !== '' && $telefono !== '' && $email);
if (!$complete) {
    http_response_code(422);
    echo json_encode(['ok' => false]);
    exit;
}

if ($tipo === 'reunion') {
    $subject = 'Solicitud de información Voz IA: ' . $empresa;
    $body = "Una persona solicita información o una reunión para ver el panel de Voz IA.\n\n"
        . "Nombre: $nombre\n"
        . "Empresa: $empresa\n"
        . "Teléfono: $telefono\n"
        . "Email: $email\n"
        . "Le viene mejor: " . ($franja !== '' ? $franja : '-') . "\n";
} else {
    $subject = 'Estudio personalizado Voz IA: ' . $empresa;
    $body = "Una persona pide su estudio personalizado gratis (llamada de 15 min) y ha descargado el informe.\n\n"
        . "Nombre: $nombre\n"
        . "Empresa: $empresa\n"
        . "Email: $email\n"
        . "Teléfono: $telefono\n"
        . "Quiere la auditoría gratuita de llamadas: $auditoria\n"
        . "Quiere novedades: $novedades\n\n"
        . "Simulación:\n$simulacion\n";
}

$headers = "From: Web Voz IA <$from>\r\n"
    . ($email ? "Reply-To: $email\r\n" : '')
    . "MIME-Version: 1.0\r\n"
    . "Content-Type: text/plain; charset=UTF-8\r\n"
    . "Content-Transfer-Encoding: 8bit";

$ok = mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);
http_response_code($ok ? 200 : 500);
echo json_encode(['ok' => $ok]);
