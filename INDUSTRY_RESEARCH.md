# Comprehensive Industry-Specific Features Research

## Overview
Each business type requires specialized features based on their operational model, compliance needs, and customer interactions.

---

## 1. TRGOVINA NA MALO (Retail)

### Business Characteristics:
- Direct consumer sales
- High transaction volume
- Inventory turnover critical
- Multiple payment methods
- Promotional pricing

### Specialized Features:
```typescript
{
  hasInventory: true,
  hasBarcodeScanning: true,      // For quick checkout
  hasExpiryTracking: true,       // For perishables
  hasCommissionTracking: true,   // For sales staff
  hasEmployees: true,
  hasShifts: true,               // Staff scheduling
  hasWarranty: true,             // Product warranties
  hasDelivery: true,             // Local delivery
}
```

### Custom Labels:
- product: 'Artikl'
- client: 'Kupac'
- order: 'Račun'
- employee: 'Prodavač'

### Dashboard Widgets:
- inventory (stock levels)
- dailySales (POS transactions)
- topProducts (bestsellers)
- lowStock (reorder alerts)
- staffPerformance (sales by employee)

### Quick Actions:
- newSale (POS checkout)
- addProduct (inventory)
- inventoryCheck (stocktake)
- priceChange (promotions)
- scanBarcode

### Reports:
- salesByProduct
- inventoryReport
- profitMargin
- staffSales

---

## 2. TRGOVINA NA VELIKO (Wholesale/B2B)

### Business Characteristics:
- Bulk sales to businesses
- Credit terms and invoicing
- Contract-based pricing
- Delivery logistics
- Longer sales cycles

### Specialized Features:
```typescript
{
  hasInventory: true,
  hasQuotes: true,               // Price quotes for clients
  hasContracts: true,            // B2B contracts
  hasFleet: true,                // Delivery vehicles
  hasBarcodeScanning: true,
  hasBatchTracking: true,        // Lot numbers
  hasRoutePlanning: true,        // Delivery routes
  hasCommissionTracking: true,
}
```

### Custom Labels:
- product: 'Artikl'
- client: 'Kupac'
- order: 'Otpremnica'
- employee: 'Prodavač'
- supplier: 'Dobavljač'

### Dashboard Widgets:
- largeOrders (bulk transactions)
- receivables (outstanding invoices)
- inventory (warehouse levels)
- monthlyTurnover
- topClients

### Quick Actions:
- newOrder (bulk order)
- addProduct
- bulkPriceUpdate
- deliveryNote
- createQuote

---

## 3. UGOSTITELJSTVO (Restaurant/Café)

### Business Characteristics:
- Real-time service
- Table management
- Kitchen coordination
- Menu management
- Staff tips

### Specialized Features:
```typescript
{
  hasInventory: true,            // Food stock
  hasServices: true,
  hasTables: true,               // Table layout
  hasDelivery: true,             // Food delivery
  hasTableReservations: true,    // Booking system
  hasRecipeManagement: true,     // Food costs
  hasEmployees: true,
  hasShifts: true,               // Waiter shifts
  hasCommissionTracking: true,    // Tips
}
```

### Custom Labels:
- product: 'Jelo/Piće'
- service: 'Usluga'
- client: 'Gost'
- order: 'Račun'
- table: 'Stol'
- employee: 'Konobar'

### Dashboard Widgets:
- activeTables (occupancy)
- dailyRevenue
- popularDishes
- staffTips
- kitchenQueue

### Quick Actions:
- newOrder (take order)
- tableReservation
- addDish (to menu)
- kitchenOrder
- closeBill

---

## 4. HOTEL/SMJESTAJ (Hospitality)

### Business Characteristics:
- Room inventory
- Booking management
- Guest services
- Housekeeping
- Seasonal pricing

### Specialized Features:
```typescript
{
  hasServices: true,
  hasAppointments: true,         // Check-in/out
  hasRoomManagement: true,       // Room status
  hasGuestManagement: true,      // Guest profiles
  hasMaintenance: true,          // Room maintenance
  hasEmployees: true,
  hasShifts: true,               // Reception shifts
}
```

### Custom Labels:
- product: 'Soba/Jedinica'
- service: 'Usluga'
- client: 'Gost'
- order: 'Račun'
- room: 'Soba'
- employee: 'Recepcionar'

### Dashboard Widgets:
- occupancyRate
- checkInsToday
- housekeepingStatus
- revenuePerRoom
- guestSatisfaction

### Quick Actions:
- newReservation
- checkIn
- checkOut
- roomService
- maintenanceRequest

---

## 5. PROIZVODNJA (Manufacturing)

### Business Characteristics:
- Batch production
- Quality control
- Material planning
- Equipment maintenance
- Traceability

### Specialized Features:
```typescript
{
  hasInventory: true,            // Raw materials & finished goods
  hasProduction: true,         // Production orders
  hasDelivery: true,
  hasQualityControl: true,       // QC checks
  hasBatchTracking: true,        // Lot traceability
  hasMaterialPlanning: true,     // MRP
  hasExpiryTracking: true,       // Shelf life
  hasEquipmentBooking: true,     // Machine scheduling
  hasMaintenance: true,          // Machine maintenance
  hasEmployees: true,
  hasShifts: true,               // Production shifts
}
```

### Custom Labels:
- product: 'Proizvod'
- service: 'Usluga'
- client: 'Kupac'
- order: 'Narudžba'
- employee: 'Radnik'
- supplier: 'Dobavljač'

### Dashboard Widgets:
- productionStatus
- batchTracking
- expiryAlerts
- qualityControl
- machineUtilization

### Quick Actions:
- newBatch
- recordQuality
- scheduleProduction
- rawMaterialOrder
- maintenanceLog

---

## 6. OBRT (Craft/Trade Services)

### Business Characteristics:
- Service appointments
- Parts inventory
- Job quotes
- Mobile service
- Customer vehicles/items

### Specialized Features:
```typescript
{
  hasInventory: true,            // Parts/materials
  hasServices: true,
  hasAppointments: true,         // Service bookings
  hasQuotes: true,               // Job estimates
  hasWarranty: true,             // Workmanship warranty
  hasMaintenance: true,          // Equipment maintenance
  hasTimeTracking: true,         // Job hours
  hasEquipmentBooking: true,     // Tools
  hasEmployees: true,
}
```

### Custom Labels:
- product: 'Dio/Materijal'
- service: 'Usluga'
- client: 'Klijent'
- order: 'Račun'
- appointment: 'Termin'
- employee: 'Majstor'
- vehicle: 'Vozilo/Alat'

### Dashboard Widgets:
- appointmentsToday
- partsInventory
- jobsInProgress
- quotesPending
- equipmentStatus

### Quick Actions:
- newQuote
- scheduleJob
- orderParts
- startJob
- invoiceJob

---

## 7. IT/TEHNOLOGIJA

### Business Characteristics:
- Project-based work
- Time tracking
- Retainer contracts
- Subscription services
- Ticket/support system

### Specialized Features:
```typescript
{
  hasServices: true,
  hasProjects: true,             // Client projects
  hasSubscriptions: true,        // SaaS/retainers
  hasTimeTracking: true,         // Billable hours
  hasContracts: true,            // SLAs
  hasEmployees: true,
  hasMaintenance: false,
}
```

### Custom Labels:
- product: 'Licenca/Paket'
- service: 'Usluga'
- client: 'Klijent'
- order: 'Faktura'
- project: 'Projekt'
- employee: 'Developer'

### Dashboard Widgets:
- activeProjects
- billableHours
- monthlyRecurring
- supportTickets
- clientHealth

### Quick Actions:
- newProject
- logHours
- createInvoice
- addRetainer
- createTicket

---

## 8. GRAĐEVINARSTVO (Construction)

### Business Characteristics:
- Long-term projects
- Cost tracking per project
- Subcontractor management
- Material procurement
- Phase-based billing

### Specialized Features:
```typescript
{
  hasInventory: true,            // Materials on-site
  hasProjects: true,             // Construction sites
  hasQuotes: true,               // Bids
  hasContracts: true,            // Construction contracts
  hasMaterialPlanning: true,     // Procurement
  hasTimeTracking: true,         // Labor hours
  hasEmployees: true,
  hasSubcontractors: true,
}
```

### Custom Labels:
- product: 'Materijal'
- service: 'Radovi'
- client: 'Investitor'
- order: 'Predračun'
- project: 'Gradilište'
- employee: 'Radnik'
- supplier: 'Dobavljač'

### Dashboard Widgets:
- activeSites
- projectCosts
- materialNeeds
- subcontractorStatus
- phaseProgress

### Quick Actions:
- newBid
- orderMaterials
- logLabor
- invoicePhase
- siteReport

---

## 9. MARKETING/OGLAŠAVANJE

### Business Characteristics:
- Campaign management
- Client approvals
- Media spend tracking
- Performance metrics
- Content calendar

### Specialized Features:
```typescript
{
  hasServices: true,
  hasProjects: true,             // Campaigns as projects
  hasTimeTracking: true,
  hasContracts: true,
  hasEmployees: true,
  hasCommissionTracking: true,
}
```

### Custom Labels:
- product: 'Paket'
- service: 'Kampanja'
- client: 'Klijent'
- order: 'Faktura'
- project: 'Kampanja'
- employee: 'Specialist'

### Dashboard Widgets:
- activeCampaigns
- clientApprovals
- mediaSpend
- roiByChannel
- contentCalendar

### Quick Actions:
- newCampaign
- logHours
- requestApproval
- generateReport
- invoiceClient

---

## 10. RAČUNOVODSTVO/PRAVO (Professional Services)

### Business Characteristics:
- Billable hours
- Client deadlines
- Document management
- Compliance tracking
- Retainer agreements

### Specialized Features:
```typescript
{
  hasServices: true,
  hasAppointments: true,         // Client meetings
  hasTimeTracking: true,         // Billable time
  hasContracts: true,            // Retainers
  hasEmployees: true,
  hasCommissionTracking: false,
}
```

### Custom Labels:
- product: 'Paket'
- service: 'Usluga'
- client: 'Klijent'
- order: 'Faktura'
- appointment: 'Sastanak'
- employee: 'Advisor'

### Dashboard Widgets:
- billableHours
- clientDeadlines
- outstandingInvoices
- retainerStatus
- utilizationRate

### Quick Actions:
- logTime
- newInvoice
- scheduleMeeting
- uploadDocument
- sendReminder

---

## Implementation Status

✅ **Completed:**
- Expanded IndustryConfig interface
- Updated trgovina_malo
- Updated trgovina_veliko
- Updated trgovina_motorna

⏳ **Remaining:**
- online_trgovina
- restoran
- fast_food
- catering
- hotel
- bar_nightclub
- prehrana
- pice
- tekstil
- ostalo

## Next Steps

To complete the configuration:
1. Add all missing feature flags to each industry
2. Update sidebar to conditionally show menu items based on features
3. Create specialized dashboard widgets for each industry
4. Implement industry-specific quick actions
5. Add custom labels throughout the UI
6. Test each industry configuration

## Menu Items by Industry

### Retail (Trgovina):
- Nadzorna ploča
- Skladište
- Prodaja (POS)
- Klijenti
- Zaposlenici
- Postavke

### Wholesale (Veleprodaja):
- Nadzorna ploča
- Skladište
- Ponude
- Klijenti
- Narudžbe
- Postavke

### Restaurant (Ugostiteljstvo):
- Nadzorna ploča
- Stolovi
- Kuhinja
- Skladište
- Rezervacije
- Postavke

### Hotel (Smještaj):
- Nadzorna ploča
- Sobe
- Gosti
- Rezervacije
- Housekeeping
- Postavke

### Manufacturing (Proizvodnja):
- Nadzorna ploča
- Skladište
- Proizvodnja
- Kvaliteta
- Održavanje
- Postavke

### Craft/Obrt:
- Nadzorna ploča
- Dijelovi
- Termini
- Projekti
- Alati
- Postavke

### IT/Technology:
- Nadzorna ploča
- Projekti
- Klijenti
- Vremenski zapis
- Pretplate
- Postavke

### Construction (Građevina):
- Nadzorna ploča
- Gradilišta
- Materijal
- Podizvođači
- Predračuni
- Postavke

### Marketing:
- Nadzorna ploča
- Kampanje
- Klijenti
- Odobrenja
- Izvješća
- Postavke

### Accounting/Legal:
- Nadzorna ploča
- Klijenti
- Rokovi
- Dokumenti
- Fakture
- Postavke
