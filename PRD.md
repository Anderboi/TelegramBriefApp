# Product Requirements Document (PRD): TelegramBriefApp

## 1. Executive Summary

**TelegramBriefApp** is a client-side web application designed to streamline the process of creating a "Technical Assignment" (Brief) for interior design projects. It guides users through a multi-step wizard to collect detailed information about the project, residents, premises, construction requirements, and equipment. The final output is a generated PDF document that serves as a formal brief for designers.

## 2. Product Goals

- **Simplify Data Collection**: Replace unstructured communication with a structured, step-by-step form.
- **Standardize Output**: Generate a consistent, professional PDF brief for every project.
- **User Convenience**: Allow users to save progress locally and resume later.
- **Offline Capability**: Function primarily as a client-side app with local storage persistence.

## 3. User Flow

The application follows a linear wizard flow with the following steps:

1.  **Common Info**: General project details (Client Name, Address, Area, Contract #).
2.  **Residents**: Details about adults (height, gender), children (age), pets, hobbies, and health issues.
3.  **Premises**: List of rooms with their types (Living, Wet, Utility, Technical) and areas.
4.  **Demolition**: Requirements for demolition (partitions, doors, windows, furniture).
5.  **Construction**: Specifications for new construction (Walls, Ceiling, Floor materials per room).
6.  **Equipment**: Detailed equipment/furniture list for each room, with smart suggestions based on room type.
7.  **Summary & PDF**: Review completion status and download the generated PDF.

## 4. Functional Requirements

### 4.1. Data Collection

- **Block 1: Common Info**
  - Fields: Client Name, Surname, Email, Phone, Address, Area (sq.m), Contract Number, Start/Final Dates, plan image upload
  - Validation: Required fields (Name, Surname, Email, Address).
- **Block 2: Residents**
  - **Adults**: Dynamic list. Fields: Height (cm), Gender.
  - **Children**: Dynamic list. Fields: Age.
  - **Pets**: Boolean toggle + Description.
  - **Other**: Hobbies, Health Issues.
- **Block 3: Premises**
  - Dynamic list of rooms.
  - Fields: Room Name, Area, Type (Living, Wet, Utility, Technical).
  - Ordering: Rooms can be reordered (implied by `order` field in schema).
- **Block 4: Demolition**
  - Toggles for: Plan Change, Entrance Door Change, Windows Change, Furniture Demolition.
  - Conditional text areas for details if a toggle is active.
- **Block 5: Construction (Mounting/Finishing)**
  - **Walls**: List of materials/types linked to specific rooms.
  - **Ceiling**: List of materials/types linked to specific rooms.
  - **Floor**: List of materials/types linked to specific rooms.
- **Block 6: Equipment**
  - For each room defined in Block 3, allow adding equipment/furniture.
  - **Smart Suggestions**: Provide default items based on room type (e.g., "Fridge" for Kitchen, "Bed" for Bedroom).




### 4.3. PDF Generation

- **Library**: Use `@react-pdf/renderer` for client-side PDF generation.
- **Content**:
  - **Header**: "Техническое задание".
  - **Sections**: Client Info, Object Info, Residents (with tables), Premises List, Demolition Plan, Construction Plan (Walls/Ceiling/Floor), Equipment List per room.
  - **Styling**: Professional layout with Roboto font (supporting Cyrillic).
- **Download**: "Download PDF" button available upon completion.

## 5. Technical Stack

- **Framework**: Next.js (App Router).
- **UI Library**: `shadcn/ui` (based on Radix UI) + Tailwind CSS.
- **Form Handling**: `react-hook-form` + `zod` for validation.
- **State Management**: `zustand`.
- **PDF Generation**: `@react-pdf/renderer`.
- **Icons**: `lucide-react`.
- **Notifications**: `sonner` for toast notifications.

## 6. Data Model (Schemas)

- **CommonData**: `clientName`, `clientSurname`, `email`, `phone`, `address`, `area`, `contractNumber`, `dates`.
- **Residents**: `adults[]` (height, gender), `children[]` (age), `hasPets`, `petDetails`, `hobbies`.
- **Premises**: `rooms[]` (name, order, area, type).
- **Demolition**: `planChange`, `entranceDoorChange`, `windowsChange`, `furnitureDemolition` (booleans + details).
- **Construction**: `floor[]`, `ceiling[]`, `walls[]` (type, material, rooms[]).
- **Equipment**: `rooms[]` -> `equipment[]` (name, quantity, manufacturer, price, etc.).

## 7. Future Improvements (Out of Scope for MVP)

- Server-side storage (Database integration).
- User authentication.
- File uploads (images/plans).
- Email integration (send PDF directly).
