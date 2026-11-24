# AbarEnergy Solar Calculator: Assumptions & Open Questions (Phase 13)

This document formalizes all provisional interpretations, engineering assumptions, open questions, and intentionally deferred features for Phase 13, categorized for formal review and sign-off by the project owner.

---

## 1. Provisional Assumptions Implemented (Pending Final Owner Sign-off)

The following assumptions were adopted to enable an engineering-grade initial implementation without inventing unauthorized formulas or coefficients:

| Ref | Domain | Provisional Assumption Adopted in Phase 13 | Technical Rationale | Impact If Modified by Owner |
|:---:|:---|:---|:---|:---|
| **A-01** | Energy Units | Total energy consumption $E$ is interpreted as **daily energy in Watt-hours per day ($\text{Wh/day}$)**, derived from $\sum (P \times Q \times H)$. | Enables direct dimensional compatibility with PSH ($\text{hours/day}$) to yield array capacity in Watts ($\text{W}$). | If $E$ is intended as monthly ($\text{kWh/month}$) or instantaneous peak power, a monthly divisor ($\div 30$) or peak-to-average conversion must be introduced. |
| **A-02** | Autonomy Duration | Battery autonomy parameter $D$ is interpreted in **days** (e.g. $1.0\text{ day}$, $1.5\text{ days}$). | In engineering sizing, battery backup time without solar irradiation is conventionally expressed in days of autonomy. | If $D$ is intended as operating hours ($h$), the formula numerator would require dividing by 24 ($D / 24$). |
| **A-03** | Battery Voltage Selection | Chemistry selection strictly forces nominal bus voltage: Lithium $\rightarrow 48\text{ V}$, Lead-Acid $\rightarrow 12\text{ V}$. | Directly mandated by owner instructions: "Lithium battery: 48 V, Lead-acid battery: 12 V." | If smaller lithium systems operate at $12\text{V}$ / $24\text{V}$ or commercial lead-acid strings operate at $48\text{V}$ / $96\text{V}$ / $192\text{V}$, multi-tier voltage selection will be required. |
| **A-04** | PSH Input Source | Peak Sun Hours ($\text{PSH}$) must be entered directly by the user as a numeric parameter. | Owner constraint prohibits inventing default irradiation values for locations. | Future integration with an official Iranian Solar Atlas (e.g., SATBA irradiation database) will enable automatic city-to-PSH resolution. |
| **A-05** | Load Cycle Interpretation | Appliance usage hours represent daily average operational time, bounded between $0.1$ and $24.0$ hours. | Prevents non-physical inputs ($> 24\text{ h/day}$). | Seasonal variation factors (winter vs. summer usage) are not yet applied. |

---

## 2. Intentionally Deferred Features (Explicitly Out of Scope for Phase 13)

Per Section 8 of the Phase 13 specification, the following features mentioned in preliminary notes are **explicitly deferred** until the project owner provides official formulas, conversion factors, or business rules:

1. **Carbon Offset ($\text{CO}_2$ Reduction)**:
   - *Status*: Deferred.
   - *Reason*: Grid emission factors for Iran ($\text{kg CO}_2 / \text{kWh}$) vary significantly between thermal generation types (gas turbine vs. combined cycle) and require an official regulatory coefficient.
2. **Tree-Equivalent Environmental Impact**:
   - *Status*: Deferred.
   - *Reason*: Tree absorption conversion factors ($\text{kg CO}_2 / \text{tree / year}$) depend on species and climate zones; no coefficient has been approved.
3. **Multi-Year Environmental & Financial Impact (10 & 25 Years)**:
   - *Status*: Deferred.
   - *Reason*: Requires approved panel degradation curves (e.g. $0.55\% / \text{year}$), inverter replacement schedules, and inflation-adjusted tariff projections.
4. **Gamification & Social Points**:
   - *Status*: Deferred.
   - *Reason*: Badges, levels, point accruals, and leaderboards are product features separate from engineering sizing and require a business specification.
5. **Shareable Social Result Cards**:
   - *Status*: Deferred.
   - *Reason*: Graphic generation and social sharing cards will be designed after calculation methodology approval.
6. **Automatic Equipment Bill-of-Materials (BOM) Matching**:
   - *Status*: Deferred.
   - *Reason*: Matching required capacity ($P, B$) to specific SKUs from the AbarEnergy product catalog requires owner-approved rounding rules (e.g. 550W bifacial vs. 580W TOPCon) and stock availability rules.

---

## 3. Open Questions for Project Owner Review

The project owner is requested to review and clarify the following technical considerations for subsequent phases:

1. **Peak Load & Inverter Sizing Rule**:
   - Does the owner wish to calculate required inverter continuous/surge power ($S_{\text{inv}}$ in $\text{kVA}$ or $\text{kW}$) based on coincident peak appliance wattage ($\sum P_i$) with a diversity factor ($k_d$), or should inverter sizing remain decoupled from load entry?
2. **System Type Expansion (On-Grid & Hybrid)**:
   - The current formulas cover off-grid systems with battery storage. What formulas should govern:
     - **On-Grid systems**: typically sized based on annual electricity bills, available roof area ($\text{m}^2$), or grid injection contract limits (no battery)?
     - **Hybrid systems**: combining self-consumption optimization, critical load backup, and peak shaving?
3. **Regional PSH Database Approval**:
   - Will AbarEnergy provide an official lookup table of solar irradiation (PSH) for Iranian provincial capitals (e.g., Tehran: 5.2, Isfahan: 5.6, Yazd: 5.8, Shiraz: 5.7, Tabriz: 4.8), or should an external API (such as NASA POWER or PVGIS) be integrated?
4. **Tariff & Economic Payback Modeling**:
   - If ROI and cost estimations are reintroduced in future phases, should pricing be dynamically linked to the AbarEnergy product catalog, or managed via an administrative tariff table?
