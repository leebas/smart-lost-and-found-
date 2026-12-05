package com.tracegrid.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "smart_matches",
    uniqueConstraints = @UniqueConstraint(columnNames = {"lost_item_id", "found_item_id"})
)
public class SmartMatch {

    public enum MatchStatus {
        POTENTIAL, CONFIRMED, REJECTED, RESOLVED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "lost_item_id", nullable = false)
    private LostItem lostItem;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "found_item_id", nullable = false)
    private FoundItem foundItem;

    @Column(name = "similarity_score", nullable = false)
    private int similarityScore;

    @Column(name = "name_score", nullable = false)
    private int nameScore;

    @Column(name = "description_score", nullable = false)
    private int descriptionScore;

    @Column(name = "category_score", nullable = false)
    private int categoryScore;

    @Column(name = "location_score", nullable = false)
    private int locationScore;

    @Column(name = "date_score", nullable = false)
    private int dateScore;

    @Column(name = "reasons_text", nullable = false, columnDefinition = "TEXT")
    private String reasonsText;

    @Column(name = "match_summary", nullable = false, length = 500)
    private String matchSummary;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MatchStatus status = MatchStatus.POTENTIAL;

    @Column(name = "engine_source", nullable = false, length = 40)
    private String engineSource = "JAVA_SIMILARITY_ENGINE";

    @Column(name = "user_confirmation_requested", nullable = false)
    private boolean userConfirmationRequested = false;

    @Column(name = "user_confirmation_note", length = 300)
    private String userConfirmationNote;

    @Column(name = "requested_by", length = 120)
    private String requestedBy;

    @Column(name = "requested_at")
    private LocalDateTime requestedAt;

    @Column(name = "reviewed_by", length = 120)
    private String reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "is_demo", nullable = false)
    private boolean demo = false;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LostItem getLostItem() { return lostItem; }
    public void setLostItem(LostItem lostItem) { this.lostItem = lostItem; }

    public FoundItem getFoundItem() { return foundItem; }
    public void setFoundItem(FoundItem foundItem) { this.foundItem = foundItem; }

    public int getSimilarityScore() { return similarityScore; }
    public void setSimilarityScore(int similarityScore) { this.similarityScore = similarityScore; }

    public int getNameScore() { return nameScore; }
    public void setNameScore(int nameScore) { this.nameScore = nameScore; }

    public int getDescriptionScore() { return descriptionScore; }
    public void setDescriptionScore(int descriptionScore) { this.descriptionScore = descriptionScore; }

    public int getCategoryScore() { return categoryScore; }
    public void setCategoryScore(int categoryScore) { this.categoryScore = categoryScore; }

    public int getLocationScore() { return locationScore; }
    public void setLocationScore(int locationScore) { this.locationScore = locationScore; }

    public int getDateScore() { return dateScore; }
    public void setDateScore(int dateScore) { this.dateScore = dateScore; }

    public String getReasonsText() { return reasonsText; }
    public void setReasonsText(String reasonsText) { this.reasonsText = reasonsText; }

    public String getMatchSummary() { return matchSummary; }
    public void setMatchSummary(String matchSummary) { this.matchSummary = matchSummary; }

    public MatchStatus getStatus() { return status; }
    public void setStatus(MatchStatus status) { this.status = status; }

    public String getEngineSource() { return engineSource; }
    public void setEngineSource(String engineSource) { this.engineSource = engineSource; }

    public boolean isUserConfirmationRequested() { return userConfirmationRequested; }
    public void setUserConfirmationRequested(boolean userConfirmationRequested) {
        this.userConfirmationRequested = userConfirmationRequested;
    }

    public String getUserConfirmationNote() { return userConfirmationNote; }
    public void setUserConfirmationNote(String userConfirmationNote) {
        this.userConfirmationNote = userConfirmationNote;
    }

    public String getRequestedBy() { return requestedBy; }
    public void setRequestedBy(String requestedBy) { this.requestedBy = requestedBy; }

    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) { this.requestedAt = requestedAt; }

    public String getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(String reviewedBy) { this.reviewedBy = reviewedBy; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }

    public boolean isDemo() { return demo; }
    public void setDemo(boolean demo) { this.demo = demo; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
