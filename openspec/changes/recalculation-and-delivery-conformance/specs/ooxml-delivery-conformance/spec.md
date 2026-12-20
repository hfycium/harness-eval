# ooxml-delivery-conformance Specification

## ADDED Requirements

### Requirement: Delivery conformance is judged uniformly for every product

OOXML package validity MUST be checked the same way for every product and batch. A package that fails strict XML well-formedness in optional metadata (for example `docProps/custom.xml` using an undeclared namespace prefix) MUST be recorded as `blocked_delivery_defect`: it is not scored as a content failure, is not recorded as zero, and does not lose its original score or status. The defect record MUST include the failing member, the parse error, and package/member hashes.

#### Scenario: Undeclared namespace prefix in optional metadata

- **WHEN** an artifact parses as a ZIP but a `docProps/*.xml` member is not namespace-well-formed
- **THEN** the artifact is recorded as `blocked_delivery_defect` with no content score and no zero adjustment, regardless of which product delivered it

#### Scenario: Same defect across products

- **WHEN** the same defect class is found in artifacts of several batches or tasks
- **THEN** the defect is attributed at the product delivery level with scope evidence (which products, which tasks, which builds) instead of being handled per batch

### Requirement: Normalized copies are diagnostics, never a batch scoring rule

A namespace-only normalized copy MAY be produced for diagnostic purposes and scored separately as `normalized_copy_diagnostic`. This MUST NOT replace the original status, MUST NOT be treated as the artifact's score unless a separately contracted, human-approved batch rule exists, and MUST NOT be used for cross-product comparison unless the same normalization procedure has been applied to every product's artifacts in that batch. Adoption of such a batch rule requires a new contract version, independent review, and human approval.

#### Scenario: Diagnostic copy alongside blocked original

- **WHEN** a normalized copy of a blocked artifact is scored
- **THEN** both the original `blocked_delivery_defect` status and the diagnostic score are kept, and the diagnostic score is labelled as such

#### Scenario: Comparing across products

- **WHEN** a batch-wide comparison is requested
- **THEN** normalized-copy diagnostics are excluded from the comparison unless every artifact in the batch went through the identical procedure

#### Scenario: Rule upgrade request

- **WHEN** someone proposes to make normalization part of scoring
- **THEN** a new contract version with batch-wide application, independent review, and human approval is required before any score changes

### Requirement: The normalizer must fail closed

Namespace normalization MUST only insert a missing standard OOXML namespace declaration into `docProps/*.xml`. It MUST refuse to operate when: the broken part is outside `docProps/`; the XML is malformed in ways other than a missing declaration; the used prefix is not on the standard-namespace whitelist; the root element does not match the registered shape; the declaration already exists; the result would still be malformed; the container is not a readable ZIP; or the package has no defect at all. After writing, it MUST verify that every other ZIP member is byte-identical and that the whole package parses, and MUST refuse otherwise.

#### Scenario: Damage outside docProps

- **WHEN** a worksheet, style, or shared-strings part is not well-formed
- **THEN** the tool refuses and reports the offending member instead of patching

#### Scenario: Already valid or unknown prefix

- **WHEN** the package is already well-formed or uses a non-standard undeclared prefix
- **THEN** the tool refuses (no-op rewrite and unknown namespaces are both out of scope)

#### Scenario: Post-write verification

- **WHEN** a normalized copy is written
- **THEN** all other members are verified byte-identical, the whole package is re-parsed, and a repair record with before/after hashes is produced; any verification failure rejects the copy

### Requirement: Content differences must survive normalization

A normalized copy MUST NOT change the content verdict relative to an intact reference. If two deliveries of the same task produce different diagnostic scores after identical normalization, the difference MUST be attributable to content, and the records MUST show the per-checkpoint reasons.

#### Scenario: Same repair, different scores

- **WHEN** two normalized copies of the same task score differently
- **THEN** the failing checkpoints are listed per copy, demonstrating the score gap comes from content and not from the repair procedure
