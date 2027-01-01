# Database

65 tables, all InnoDB and utf8mb4. The source is `server/db/migrations`. Every table also has `created_at` and `updated_at` unless it is a short-lived one. `is_sample` marks rows made by `npm run seed:demo`.

## People and access

Passwords and link tokens are stored only as hashes. Two-step secrets and provider keys are encrypted with `APP_SECRET`.

```mermaid
erDiagram
  roles {
    int id PK
    varchar key UK
    varchar name
    longtext permissions
  }
  users {
    int id PK
    varchar email UK
    varchar password_hash
    varchar first_name
    varchar last_name
    varchar phone
    varchar country
    int role_id FK
    varchar status
    datetime deleted_at
  }
  sessions {
    varchar sid PK
    int user_id
    longtext data
    datetime expires_at
    varchar ip
    varchar agent
    datetime seen_at
  }
  tokens {
    int id PK
    varchar kind
    varchar hash UK
    int user_id FK
    datetime expires_at
    datetime used_at
  }
  rate_limits {
    varchar key PK
    int hits
    bigint reset_at
  }
  audit_log {
    int id PK
    int user_id FK
    varchar action
    varchar entity
    varchar entity_id
    varchar summary
    longtext before
    longtext after
    varchar ip
  }
  users ||--o{ audit_log : user_id
  users ||--o{ tokens : user_id
  roles ||--o{ users : role_id
```

## Pages and content

`pages.draft` holds unpublished edits; `sections` holds what is live; `revisions` keeps earlier versions.

```mermaid
erDiagram
  pages {
    int id PK
    varchar slug UK
    varchar title
    varchar kind
    varchar status
    varchar seo_title
    varchar seo_description
    int seo_image_id
    tinyint noindex
    datetime deleted_at
  }
  sections {
    int id PK
    int page_id FK
    varchar type
    int position
    tinyint visible
    longtext data
  }
  revisions {
    int id PK
    varchar entity
    int entity_id
    longtext data
    int user_id FK
  }
  menu_items {
    int id PK
    varchar location
    varchar label
    varchar url
    int parent_id FK
    tinyint visible
    int position
  }
  redirects {
    int id PK
    varchar source UK
    varchar target
    int code
  }
  settings {
    varchar key PK
    longtext value
    tinyint encrypted
  }
  media {
    int id PK
    varchar disk
    varchar path
    varchar filename
    varchar mime
    varchar kind
    bigint size
    int width
    int height
    varchar folder
  }
  email_templates {
    varchar key PK
    varchar name
    varchar subject
    longtext body
    varchar variables
  }
  scripts {
    int id PK
    varchar name
    varchar type
    varchar preset
    longtext code
    varchar placement
    varchar page_rule
    text page_list
    varchar device
  }
  csp_reports {
    int id PK
    int script_id
    varchar directive
    varchar blocked
    int hits
  }
  articles {
    int id PK
    varchar slug UK
    varchar title
    text excerpt
    longtext body
    int category_id FK
    varchar tags
    int cover_id FK
    int audio_id FK
    varchar status
    tinyint is_sample
    datetime deleted_at
  }
  article_categories {
    int id PK
    varchar slug UK
    varchar name
    int position
  }
  faqs {
    int id PK
    varchar question
    text answer
    varchar category
    int service_id FK
    varchar status
    int position
    tinyint is_sample
  }
  work {
    int id PK
    varchar slug UK
    varchar title
    varchar artist
    varchar role
    varchar genre
    varchar format
    int year
    text summary
    int cover_id FK
    int demo_id FK
    int audio_id FK
    varchar status
    tinyint is_sample
    datetime deleted_at
  }
  testimonials {
    int id PK
    text quote
    varchar name
    varchar role
    int image_id FK
    varchar status
    int position
    tinyint is_sample
  }
  awards {
    int id PK
    varchar title
    varchar organisation
    int year
    varchar url
    varchar status
    int position
    tinyint is_sample
  }
  press {
    int id PK
    varchar title
    varchar outlet
    varchar kind
    varchar url
    date published_on
    text summary
    int file_id FK
    varchar status
    tinyint is_sample
  }
  team {
    int id PK
    varchar name
    varchar role
    text bio
    int image_id FK
    varchar status
    int position
    tinyint is_sample
  }
  equipment {
    int id PK
    varchar name
    varchar category
    varchar detail
    varchar status
    int position
    tinyint is_sample
  }
  gallery {
    int id PK
    int image_id FK
    varchar caption
    varchar status
    int position
    tinyint is_sample
  }
  media ||--o{ articles : audio_id
  article_categories ||--o{ articles : category_id
  media ||--o{ articles : cover_id
  services ||--o{ faqs : service_id
  media ||--o{ gallery : image_id
  menu_items ||--o{ menu_items : parent_id
  media ||--o{ press : file_id
  pages ||--o{ sections : page_id
  media ||--o{ team : image_id
  media ||--o{ testimonials : image_id
  media ||--o{ work : audio_id
  media ||--o{ work : cover_id
  demos ||--o{ work : demo_id
```

## Services, prices and store

`prices` and `cart_items`/`order_items` point to several kinds of item, so those links are checked by the app instead of a foreign key. Money is kept in whole cents or kobo.

```mermaid
erDiagram
  service_groups {
    int id PK
    varchar slug UK
    varchar name
    varchar summary
    int position
  }
  services {
    int id PK
    int group_id FK
    varchar slug UK
    varchar name
    varchar headline
    text summary
    text audience
    longtext included
    longtext needs
    int demo_id FK
    int image_id FK
    varchar status
    tinyint is_sample
    datetime deleted_at
  }
  packages {
    int id PK
    varchar slug UK
    varchar name
    varchar summary
    longtext included
    varchar unit
    varchar status
    int position
    tinyint is_sample
  }
  addons {
    int id PK
    varchar slug UK
    varchar name
    varchar summary
    varchar unit
    varchar status
    int position
    tinyint is_sample
  }
  prices {
    int id PK
    varchar owner_type
    int owner_id
    varchar currency
    bigint amount
    tinyint confirmed
  }
  demos {
    int id PK
    varchar slug UK
    varchar title
    varchar genre
    varchar label
    text description
    int rough_id FK
    int finished_id FK
    longtext notes
    varchar status
    tinyint is_sample
  }
  demo_stems {
    int id PK
    int demo_id FK
    varchar channel
    int media_id FK
    float start_gain
    float start_pan
    float target_gain
    float target_pan
    float target_reverb
  }
  products {
    int id PK
    varchar slug UK
    varchar title
    varchar category
    text summary
    longtext body
    longtext contents
    varchar version
    varchar format
    int file_id FK
    int preview_id FK
    int cover_id FK
    varchar status
    tinyint is_sample
    datetime deleted_at
  }
  workshops {
    int id PK
    varchar slug UK
    varchar title
    text summary
    longtext body
    longtext outline
    varchar level
    varchar length
    varchar mode
    int replay_id FK
    int cover_id FK
    varchar status
    tinyint is_sample
    datetime deleted_at
  }
  workshop_interest {
    int id PK
    int workshop_id FK
    varchar email
    varchar name
  }
  workshop_access {
    int id PK
    int workshop_id FK
    int order_id FK
    varchar email
  }
  coupons {
    int id PK
    varchar code UK
    varchar kind
    int percent
    bigint amount
    varchar currency
    bigint balance
    int max_uses
    int uses
  }
  carts {
    int id PK
    varchar token UK
    varchar coupon_code
  }
  cart_items {
    int id PK
    int cart_id FK
    varchar item_type
    int item_id
  }
  orders {
    int id PK
    varchar ref UK
    varchar token UK
    int user_id FK
    varchar name
    varchar email
    varchar country
    varchar currency
    bigint subtotal
    varchar status
  }
  order_items {
    int id PK
    int order_id FK
    varchar item_type
    int item_id
    varchar title
    bigint amount
    int downloads
  }
  carts ||--o{ cart_items : cart_id
  demos ||--o{ demo_stems : demo_id
  orders ||--o{ order_items : order_id
  demos ||--o{ services : demo_id
  service_groups ||--o{ services : group_id
  orders ||--o{ workshop_access : order_id
  workshops ||--o{ workshop_access : workshop_id
  workshops ||--o{ workshop_interest : workshop_id
```

## Booking, projects and payments

Times are stored in UTC. `block_start` and `block_end` include the buffers and are what the overlap check uses. `webhook_events` has a unique key for each provider event, so repeats count once.

```mermaid
erDiagram
  booking_resources {
    int id PK
    varchar name
    varchar kind
    int user_id FK
    varchar status
    int position
    tinyint is_sample
  }
  resource_services {
    int id PK
    int resource_id FK
    int service_id FK
  }
  availability_rules {
    int id PK
    int resource_id FK
    int weekday
    varchar start_time
    varchar end_time
  }
  blocked_dates {
    int id PK
    int resource_id FK
    datetime starts_at
    datetime ends_at
    varchar reason
  }
  booking_holds {
    int id PK
    varchar token UK
    int resource_id FK
    int service_id FK
    datetime starts_at
    datetime ends_at
    datetime block_start
    datetime block_end
    int units
    datetime expires_at
  }
  bookings {
    int id PK
    varchar ref UK
    int service_id FK
    int resource_id FK
    int user_id FK
    varchar name
    varchar email
    varchar phone
    text notes
    varchar status
  }
  briefs {
    int id PK
    varchar ref UK
    varchar token UK
    varchar kind
    int step
    varchar status
    varchar name
    varchar email
    varchar artist
    int user_id FK
    int service_id FK
    int sketch_id FK
  }
  files {
    int id PK
    varchar uuid UK
    varchar owner_type
    int owner_id
    int user_id FK
    varchar filename
    varchar path
    varchar mime
    bigint size
  }
  projects {
    int id PK
    varchar ref UK
    int brief_id FK
    int user_id FK
    int service_id FK
    int assignee_id FK
    varchar title
    varchar status
    date due_on
    datetime deleted_at
  }
  project_versions {
    int id PK
    int project_id FK
    varchar label
    varchar kind
    int file_id FK
    text notes
    datetime approved_at
  }
  version_comments {
    int id PK
    int version_id FK
    int user_id FK
    float at_seconds
    text body
    datetime resolved_at
  }
  project_messages {
    int id PK
    int project_id FK
    int user_id FK
    text body
    tinyint from_studio
    datetime read_at
  }
  quotes {
    int id PK
    varchar ref UK
    varchar token UK
    int brief_id FK
    int project_id FK
    int user_id FK
    varchar name
    varchar email
    varchar currency
    varchar status
  }
  quote_items {
    int id PK
    int quote_id FK
    varchar description
    int quantity
    bigint unit_amount
    int position
  }
  invoices {
    int id PK
    varchar ref UK
    varchar token UK
    varchar kind
    int quote_id FK
    int project_id FK
    int booking_id FK
    int order_id FK
    int user_id FK
    varchar status
  }
  payments {
    int id PK
    varchar ref UK
    int invoice_id FK
    varchar provider
    varchar provider_ref
    varchar currency
    bigint amount
    varchar status
    int proof_id FK
  }
  refunds {
    int id PK
    int payment_id FK
    bigint amount
    varchar reason
    int user_id FK
  }
  webhook_events {
    int id PK
    varchar provider
    varchar event_id
    varchar result
  }
  booking_resources ||--o{ availability_rules : resource_id
  booking_resources ||--o{ blocked_dates : resource_id
  booking_resources ||--o{ bookings : resource_id
  services ||--o{ bookings : service_id
  booking_resources ||--o{ booking_holds : resource_id
  services ||--o{ booking_holds : service_id
  services ||--o{ briefs : service_id
  sketches ||--o{ briefs : sketch_id
  bookings ||--o{ invoices : booking_id
  orders ||--o{ invoices : order_id
  projects ||--o{ invoices : project_id
  quotes ||--o{ invoices : quote_id
  invoices ||--o{ payments : invoice_id
  files ||--o{ payments : proof_id
  briefs ||--o{ projects : brief_id
  services ||--o{ projects : service_id
  projects ||--o{ project_messages : project_id
  files ||--o{ project_versions : file_id
  projects ||--o{ project_versions : project_id
  briefs ||--o{ quotes : brief_id
  projects ||--o{ quotes : project_id
  quotes ||--o{ quote_items : quote_id
  payments ||--o{ refunds : payment_id
  booking_resources ||--o{ resource_services : resource_id
  services ||--o{ resource_services : service_id
  project_versions ||--o{ version_comments : version_id
```

## Messages and everything else

```mermaid
erDiagram
  contact_messages {
    int id PK
    varchar name
    varchar email
    varchar phone
    varchar subject
    text body
    varchar status
    text reply
    datetime replied_at
  }
  email_log {
    int id PK
    varchar to_email
    varchar subject
    varchar template
    varchar status
    varchar error
  }
  jobs {
    int id PK
    varchar kind
    longtext payload
    varchar status
    int attempts
    datetime run_at
    varchar error
  }
  sketches {
    int id PK
    varchar slug UK
    varchar title
    longtext data
    varchar status
    int plays
  }
  subscribers {
    int id PK
    varchar email UK
    varchar status
    varchar token UK
    varchar source
    datetime confirmed_at
  }
```

Links to `media` and `users` from other groups are left out of the drawings to keep them readable. They are listed here with what happens when the other row is deleted.

| Table | Column | Points to | On delete |
|---|---|---|---|
| articles | audio_id | media | set null |
| articles | category_id | article_categories | set null |
| articles | cover_id | media | set null |
| audit_log | user_id | users | set null |
| availability_rules | resource_id | booking_resources | cascade |
| blocked_dates | resource_id | booking_resources | set null |
| bookings | resource_id | booking_resources | set null |
| bookings | service_id | services | set null |
| bookings | user_id | users | set null |
| booking_holds | resource_id | booking_resources | cascade |
| booking_holds | service_id | services | cascade |
| booking_resources | user_id | users | set null |
| briefs | service_id | services | set null |
| briefs | sketch_id | sketches | set null |
| briefs | user_id | users | set null |
| cart_items | cart_id | carts | cascade |
| demos | finished_id | media | set null |
| demos | rough_id | media | set null |
| demo_stems | demo_id | demos | cascade |
| demo_stems | media_id | media | set null |
| faqs | service_id | services | set null |
| files | user_id | users | set null |
| gallery | image_id | media | set null |
| invoices | booking_id | bookings | set null |
| invoices | order_id | orders | set null |
| invoices | project_id | projects | set null |
| invoices | quote_id | quotes | set null |
| invoices | user_id | users | set null |
| menu_items | parent_id | menu_items | set null |
| orders | user_id | users | set null |
| order_items | order_id | orders | cascade |
| payments | invoice_id | invoices | cascade |
| payments | proof_id | files | set null |
| press | file_id | media | set null |
| products | cover_id | media | set null |
| products | file_id | media | set null |
| products | preview_id | media | set null |
| projects | assignee_id | users | set null |
| projects | brief_id | briefs | set null |
| projects | service_id | services | set null |
| projects | user_id | users | set null |
| project_messages | project_id | projects | cascade |
| project_messages | user_id | users | set null |
| project_versions | file_id | files | set null |
| project_versions | project_id | projects | cascade |
| quotes | brief_id | briefs | set null |
| quotes | project_id | projects | set null |
| quotes | user_id | users | set null |
| quote_items | quote_id | quotes | cascade |
| refunds | payment_id | payments | cascade |
| refunds | user_id | users | set null |
| resource_services | resource_id | booking_resources | cascade |
| resource_services | service_id | services | cascade |
| revisions | user_id | users | set null |
| sections | page_id | pages | cascade |
| services | demo_id | demos | set null |
| services | group_id | service_groups | set null |
| services | image_id | media | set null |
| team | image_id | media | set null |
| testimonials | image_id | media | set null |
| tokens | user_id | users | cascade |
| users | role_id | roles | set null |
| version_comments | user_id | users | set null |
| version_comments | version_id | project_versions | cascade |
| work | audio_id | media | set null |
| work | cover_id | media | set null |
| work | demo_id | demos | set null |
| workshops | cover_id | media | set null |
| workshops | replay_id | media | set null |
| workshop_access | order_id | orders | cascade |
| workshop_access | workshop_id | workshops | cascade |
| workshop_interest | workshop_id | workshops | cascade |
