@echo off
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" ^
--user-data-dir="C:\NetizenRaid\ChromeProfile" ^
--disable-backgrounding-occluded-windows ^
--disable-background-timer-throttling ^
--disable-renderer-backgrounding ^
--disable-features=CalculateNativeWinOcclusion ^
"%~dp0dist\index.html"
exit

