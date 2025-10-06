(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-BATCH-NOT-FOUND u101)
(define-constant ERR-INVALID-HASH u102)
(define-constant ERR-INVALID-EVENT-TYPE u103)
(define-constant ERR-INVALID-DESCRIPTION u104)
(define-constant ERR-EVENT-LIST-FULL u105)
(define-constant ERR-INVALID-BATCH-ID u106)
(define-constant ERR-INVALID-NUTRIENT-LEVEL u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u109)
(define-constant ERR-INVALID-STATUS u110)
(define-constant ERR-INVALID-OWNER u111)
(define-constant ERR-UPDATE-NOT-ALLOWED u112)
(define-constant ERR-INVALID-UPDATE-PARAM u113)
(define-constant ERR-MAX-BATCHES-EXCEEDED u114)
(define-constant ERR-INVALID-FOOD-TYPE u115)
(define-constant ERR-INVALID-NUTRIENT-CATEGORY u116)
(define-constant ERR-INVALID-QUANTITY u117)
(define-constant ERR-INVALID-LOCATION u118)
(define-constant ERR-INVALID-CURRENCY u119)
(define-constant ERR-INVALID-EXPIRY u120)

(define-data-var next-batch-id uint u0)
(define-data-var max-batches uint u10000)
(define-data-var authority-contract (optional principal) none)

(define-map Batches
  { batch-id: uint }
  {
    nutrient-hash: (buff 32),
    description: (string-ascii 256),
    creator: principal,
    last-updated: uint,
    events: (list 100 { event-type: (string-ascii 50), nutrient-hash: (buff 32), timestamp: uint, updater: principal, nutrient-level: uint, status: bool }),
    food-type: (string-ascii 50),
    nutrient-category: (string-ascii 50),
    quantity: uint,
    location: (string-ascii 100),
    currency: (string-ascii 20),
    expiry: uint,
    status: bool
  }
)

(define-map batch-updates
  { batch-id: uint }
  {
    update-description: (string-ascii 256),
    update-timestamp: uint,
    updater: principal,
    update-nutrient-level: uint
  }
)

(define-read-only (get-batch (id uint))
  (map-get? Batches { batch-id: id })
)

(define-read-only (get-batch-updates (id uint))
  (map-get? batch-updates { batch-id: id })
)

(define-private (validate-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-HASH))
)

(define-private (validate-event-type (type (string-ascii 50)))
  (if (and (> (len type) u0) (<= (len type) u50))
      (ok true)
      (err ERR-INVALID-EVENT-TYPE))
)

(define-private (validate-description (desc (string-ascii 256)))
  (if (and (> (len desc) u0) (<= (len desc) u256))
      (ok true)
      (err ERR-INVALID-DESCRIPTION))
)

(define-private (validate-nutrient-level (level uint))
  (if (> level u0)
      (ok true)
      (err ERR-INVALID-NUTRIENT-LEVEL))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-food-type (type (string-ascii 50)))
  (if (or (is-eq type "flour") (is-eq type "rice") (is-eq type "oil"))
      (ok true)
      (err ERR-INVALID-FOOD-TYPE))
)

(define-private (validate-nutrient-category (cat (string-ascii 50)))
  (if (or (is-eq cat "vitamin") (is-eq cat "mineral") (is-eq cat "protein"))
      (ok true)
      (err ERR-INVALID-NUTRIENT-CATEGORY))
)

(define-private (validate-quantity (qty uint))
  (if (> qty u0)
      (ok true)
      (err ERR-INVALID-QUANTITY))
)

(define-private (validate-location (loc (string-ascii 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-currency (cur (string-ascii 20)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-expiry (exp uint))
  (if (> exp block-height)
      (ok true)
      (err ERR-INVALID-EXPIRY))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (create-batch
  (nutrient-hash (buff 32))
  (description (string-ascii 256))
  (food-type (string-ascii 50))
  (nutrient-category (string-ascii 50))
  (quantity uint)
  (location (string-ascii 100))
  (currency (string-ascii 20))
  (expiry uint)
  (nutrient-level uint)
)
  (let (
        (next-id (var-get next-batch-id))
        (current-max (var-get max-batches))
        (authority (var-get authority-contract))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-BATCHES-EXCEEDED))
    (try! (validate-hash nutrient-hash))
    (try! (validate-description description))
    (try! (validate-food-type food-type))
    (try! (validate-nutrient-category nutrient-category))
    (try! (validate-quantity quantity))
    (try! (validate-location location))
    (try! (validate-currency currency))
    (try! (validate-expiry expiry))
    (try! (validate-nutrient-level nutrient-level))
    (asserts! (is-some authority) (err ERR-AUTHORITY-NOT-VERIFIED))
    (map-set Batches { batch-id: next-id }
      {
        nutrient-hash: nutrient-hash,
        description: description,
        creator: tx-sender,
        last-updated: block-height,
        events: (list ),
        food-type: food-type,
        nutrient-category: nutrient-category,
        quantity: quantity,
        location: location,
        currency: currency,
        expiry: expiry,
        status: true
      }
    )
    (var-set next-batch-id (+ next-id u1))
    (print { event: "batch-created", id: next-id })
    (ok next-id)
  )
)

(define-public (add-nutrient-event
  (batch-id uint)
  (nutrient-hash (buff 32))
  (event-type (string-ascii 50))
  (description (string-ascii 256))
  (nutrient-level uint)
  (status bool)
)
  (let
    (
      (batch (unwrap! (map-get? Batches { batch-id: batch-id }) (err ERR-BATCH-NOT-FOUND)))
      (caller tx-sender)
      (current-block-height block-height)
      (events (get events batch))
    )
    (asserts! (is-eq (get creator batch) caller) (err ERR-NOT-AUTHORIZED))
    (try! (validate-hash nutrient-hash))
    (try! (validate-event-type event-type))
    (try! (validate-description description))
    (try! (validate-nutrient-level nutrient-level))
    (asserts! (< (len events) u100) (err ERR-EVENT-LIST-FULL))
    (map-set Batches
      { batch-id: batch-id }
      (merge batch
        {
          nutrient-hash: nutrient-hash,
          description: description,
          last-updated: current-block-height,
          events: (unwrap-panic (as-max-len? (append events { event-type: event-type, nutrient-hash: nutrient-hash, timestamp: current-block-height, updater: caller, nutrient-level: nutrient-level, status: status }) u100))
        }
      )
    )
    (print { event: "nutrient-event-added", id: batch-id })
    (ok true)
  )
)

(define-public (update-batch
  (batch-id uint)
  (update-description (string-ascii 256))
  (update-nutrient-level uint)
)
  (let ((batch (map-get? Batches { batch-id: batch-id })))
    (match batch
      b
        (begin
          (asserts! (is-eq (get creator b) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-description update-description))
          (try! (validate-nutrient-level update-nutrient-level))
          (map-set Batches { batch-id: batch-id }
            (merge b
              {
                description: update-description,
                last-updated: block-height
              }
            )
          )
          (map-set batch-updates { batch-id: batch-id }
            {
              update-description: update-description,
              update-timestamp: block-height,
              updater: tx-sender,
              update-nutrient-level: update-nutrient-level
            }
          )
          (print { event: "batch-updated", id: batch-id })
          (ok true)
        )
      (err ERR-BATCH-NOT-FOUND)
    )
  )
)

(define-read-only (get-batch-details (batch-id uint))
  (map-get? Batches { batch-id: batch-id })
)

(define-read-only (get-latest-nutrient-hash (batch-id uint))
  (match (map-get? Batches { batch-id: batch-id })
    batch (ok (get nutrient-hash batch))
    (err ERR-BATCH-NOT-FOUND)
  )
)

(define-read-only (get-batch-count)
  (ok (var-get next-batch-id))
)