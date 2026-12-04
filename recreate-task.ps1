$xml = Get-Content "C:\Users\ka4li\My_Projects\daily-brief\task-daily-brief.xml" -Raw
Register-ScheduledTask -Xml $xml -TaskName "RC's Morning Brief" -Force
Write-Host "Task recreated with WakeToRun=true and RunLevel=HighestAvailable"