$cred = Get-Credential -UserName 'DESKTOP-NJVM8E1\ka4li' -Message 'Enter password for Task Scheduler'
$xml = Get-Content 'C:\Users\ka4li\My_Projects\daily-brief\task-daily-brief.xml' -Raw
Register-ScheduledTask -Xml $xml -TaskName "RC's Morning Brief" -Force -User $cred.UserName -Password $cred.GetNetworkCredential().Password
Write-Host "Task created successfully with WakeToRun=true and RunLevel=HighestAvailable"