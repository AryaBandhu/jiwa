param([switch]$Speak)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
if ($Speak) {
    $speaker = [System.Speech.Synthesis.SpeechSynthesizer]::new()
    try { $speaker.Speak([Console]::ReadLine()) } finally { $speaker.Dispose() }
    exit
}
$recognizers = @([System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers())
$chosen = $recognizers | Where-Object { $_.Culture.Name -eq 'en-US' } | Select-Object -First 1
if ($null -eq $chosen) {
    $chosen = $recognizers | Where-Object { $_.Culture.Name -like 'en-*' } | Select-Object -First 1
}
if ($null -eq $chosen) {
    $chosen = $recognizers | Select-Object -First 1
}
if ($null -eq $chosen) {
    [Console]::WriteLine('ERROR no_recognizer')
    exit 1
}
$engine = [System.Speech.Recognition.SpeechRecognitionEngine]::new($chosen.Culture)
try {
    $engine.LoadGrammar([System.Speech.Recognition.DictationGrammar]::new())
    try {
        $engine.SetInputToDefaultAudioDevice()
    } catch {
        [Console]::WriteLine('ERROR no_microphone')
        exit 1
    }
    [Console]::WriteLine('READY')
    while ($true) {
        $r = $engine.Recognize([TimeSpan]::FromSeconds(4))
        if ($null -ne $r -and $r.Confidence -ge 0.50) {
            [Console]::WriteLine('TEXT ' + $r.Text)
        }
    }
} finally { $engine.Dispose() }
