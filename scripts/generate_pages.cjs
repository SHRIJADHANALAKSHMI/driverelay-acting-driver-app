const fs = require('fs');
const path = require('path');
const customerDir = path.join('D:/DriveRelay/apps/web/src/pages/customer');
const driverDir = path.join('D:/DriveRelay/apps/web/src/pages/driver');
if (!fs.existsSync(customerDir)) fs.mkdirSync(customerDir, {recursive: true});
if (!fs.existsSync(driverDir)) fs.mkdirSync(driverDir, {recursive: true});

const createPage = (dir, name) => {
  fs.writeFileSync(path.join(dir, name + '.tsx'), 
    `export function ${name}() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">${name.replace('Page', '').replace(/([A-Z])/g, ' $1').trim()}</h1>
      <p className="text-muted-foreground">This page is currently under construction.</p>
    </div>
  );
}
`);
};

['CustomerBookPage', 'CustomerVehiclesPage', 'CustomerTripPage', 'CustomerBookingsPage', 'CustomerReportsPage', 'CustomerProfilePage', 'CustomerSupportPage'].forEach(p => createPage(customerDir, p));
['DriverAvailabilityPage', 'DriverRequestsPage', 'DriverTripPage', 'DriverVerificationPage', 'DriverPerformancePage', 'DriverSupportPage'].forEach(p => createPage(driverDir, p));
console.log('Pages generated');
