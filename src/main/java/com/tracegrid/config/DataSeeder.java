package com.tracegrid.config;

import com.tracegrid.entity.*;
import com.tracegrid.repository.*;
import com.tracegrid.service.MatchingService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final LostItemRepository lostItemRepository;
    private final FoundItemRepository foundItemRepository;
    private final SmartMatchRepository matchRepository;
    private final ClaimRepository claimRepository;
    private final NotificationRepository notificationRepository;
    private final ActivityLogRepository activityRepository;
    private final PasswordEncoder passwordEncoder;
    private final MatchingService matchingService;

    public DataSeeder(
        UserRepository userRepository,
        CategoryRepository categoryRepository,
        LostItemRepository lostItemRepository,
        FoundItemRepository foundItemRepository,
        SmartMatchRepository matchRepository,
        ClaimRepository claimRepository,
        NotificationRepository notificationRepository,
        ActivityLogRepository activityRepository,
        PasswordEncoder passwordEncoder,
        MatchingService matchingService
    ) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.lostItemRepository = lostItemRepository;
        this.foundItemRepository = foundItemRepository;
        this.matchRepository = matchRepository;
        this.claimRepository = claimRepository;
        this.notificationRepository = notificationRepository;
        this.activityRepository = activityRepository;
        this.passwordEncoder = passwordEncoder;
        this.matchingService = matchingService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() == 0) {
            seedDemoDataset();
        }
    }

    @Transactional
    public void seedDemoDataset() {
        seedDefaultCategories();

        User maya = userRepository.findByEmailIgnoreCase("maya.lin@campus.edu").orElseGet(() -> {
            User u = new User();
            u.setName("Maya Lin");
            u.setEmail("maya.lin@campus.edu");
            u.setPasswordHash(passwordEncoder.encode("UserDemo2026!"));
            u.setRole(User.Role.USER);
            u.setActive(true);
            u.setDepartment("Computer Science");
            u.setAvatarInitials("ML");
            u.setDemo(true);
            return userRepository.save(u);
        });

        User marcus = userRepository.findByEmailIgnoreCase("m.sterling@campus.edu").orElseGet(() -> {
            User u = new User();
            u.setName("Marcus Sterling");
            u.setEmail("m.sterling@campus.edu");
            u.setPasswordHash(passwordEncoder.encode("UserDemo2026!"));
            u.setRole(User.Role.USER);
            u.setActive(true);
            u.setDepartment("Electrical Engineering");
            u.setAvatarInitials("MS");
            u.setDemo(true);
            return userRepository.save(u);
        });

        User admin = userRepository.findByEmailIgnoreCase("admin.vance@campus.edu").orElseGet(() -> {
            User u = new User();
            u.setName("Elena Vance");
            u.setEmail("admin.vance@campus.edu");
            u.setPasswordHash(passwordEncoder.encode("AdminDemo2026!"));
            u.setRole(User.Role.ADMIN);
            u.setActive(true);
            u.setDepartment("Campus Security Office");
            u.setAvatarInitials("EV");
            u.setDemo(true);
            return userRepository.save(u);
        });

        if (lostItemRepository.countByDemoTrue() > 0) {
            return;
        }

        LostItem lostLaptop = saveLost("Dell Inspiron 14 Silver Laptop",
            "Silver 14-inch Dell laptop left on a study table on the second floor of the Central Library.",
            "Electronics", "Central Library - 2nd Floor Study Table", "Central Library",
            LocalDate.now().minusDays(2), "Silver / Dell",
            "Small scratch near left USB port", LostItem.Status.MATCHED, maya);

        FoundItem foundLaptop = saveFound("Silver 14-inch Dell Laptop",
            "Found a silver Dell laptop unattended on a study desk on Central Library 2nd floor.",
            "Electronics", "Central Library - 2nd Floor Desk", "Central Library",
            LocalDate.now().minusDays(2), "Silver / Dell",
            "Scratch near left USB port", FoundItem.Status.MATCHED, admin);

        LostItem lostBag = saveLost("Dark Blue College Backpack",
            "Dark blue backpack containing a Java programming notebook and pen pouch, lost outside Room 304.",
            "Bags & Luggage", "Engineering Block - Outside Room 304", "Engineering Block",
            LocalDate.now().minusDays(3), "Dark Blue / Wildcraft",
            "Front zipper pocket with red keychain tag", LostItem.Status.MATCHED, marcus);

        FoundItem foundBag = saveFound("Blue College Backpack with Notebook",
            "Found a dark blue college backpack on a bench outside Room 304 with a Java notebook inside.",
            "Bags & Luggage", "Engineering Block - Bench near 304", "Engineering Block",
            LocalDate.now().minusDays(3), "Dark Blue / Wildcraft",
            "Red tag on front zip pocket", FoundItem.Status.MATCHED, admin);

        LostItem lostPhone = saveLost("Samsung Galaxy A54 Mobile Phone",
            "Black Samsung Galaxy A54 smartphone in a matte black back cover, lost near the campus canteen.",
            "Electronics", "College Canteen - Counter 2", "Student Union",
            LocalDate.now().minusDays(1), "Black / Samsung",
            "Blue college sticker on back cover", LostItem.Status.PENDING, maya);

        FoundItem foundPhone = saveFound("Black Samsung Smartphone with Cover",
            "Found a black Samsung mobile phone with a matte black case and blue sticker at the canteen.",
            "Electronics", "Student Union - Canteen Table", "Student Union",
            LocalDate.now().minusDays(1), "Black / Samsung",
            "Blue sticker on case", FoundItem.Status.PENDING, admin);

        LostItem lostId = saveLost("College Student ID Card with Blue Lanyard",
            "Lost my engineering college ID card attached to a blue neck lanyard near the Computer Lab.",
            "Documents & IDs", "CS Department - Lab 2", "Engineering Block",
            LocalDate.now().minusDays(1), "White & Blue / College ID",
            "Roll number 22CS104 printed on front", LostItem.Status.PENDING, maya);

        FoundItem foundBook = saveFound("Data Structures & Algorithms Textbook",
            "Found a Java Data Structures textbook with handwritten notes inside Lecture Hall 101.",
            "Academic Gear", "Main Academic Block - Room 101", "Science Pavilion",
            LocalDate.now().minusDays(4), "Blue Cover / Pearson",
            "Student notes written on page 12", FoundItem.Status.PENDING, admin);

        SmartMatch laptopMatch = createMatch(lostLaptop, foundLaptop, SmartMatch.MatchStatus.CONFIRMED, admin.getName());
        SmartMatch bagMatch = createMatch(lostBag, foundBag, SmartMatch.MatchStatus.POTENTIAL, null);
        createMatch(lostPhone, foundPhone, SmartMatch.MatchStatus.POTENTIAL, null);

        if (claimRepository.count() == 0) {
            Claim approvedClaim = new Claim();
            approvedClaim.setFoundItem(foundLaptop);
            approvedClaim.setLostItem(lostLaptop);
            approvedClaim.setMatch(laptopMatch);
            approvedClaim.setClaimant(maya);
            approvedClaim.setProofColorBrand("Silver / Dell Inspiron 14");
            approvedClaim.setProofIdentifyingMarks("Small scratch near left USB port");
            approvedClaim.setProofDescription("Left on 2nd floor study table; BIOS asset tag ends in 4829.");
            approvedClaim.setProofLocationDetails("Central Library 2nd Floor near quiet corner desk");
            approvedClaim.setStatus(Claim.ClaimStatus.APPROVED);
            approvedClaim.setAdminNotes("Serial & scratch verified against custody laptop.");
            approvedClaim.setReviewedBy(admin.getName());
            approvedClaim.setReviewedAt(java.time.LocalDateTime.now().minusDays(1));
            approvedClaim.setDemo(true);
            claimRepository.save(approvedClaim);

            Claim pendingClaim = new Claim();
            pendingClaim.setFoundItem(foundBag);
            pendingClaim.setLostItem(lostBag);
            pendingClaim.setMatch(bagMatch);
            pendingClaim.setClaimant(marcus);
            pendingClaim.setProofColorBrand("Dark Blue / Wildcraft");
            pendingClaim.setProofIdentifyingMarks("Red keychain tag on front zipper pocket");
            pendingClaim.setProofDescription("Contains a Java programming spiral notebook and black pen pouch.");
            pendingClaim.setProofLocationDetails("Bench right outside Engineering Room 304");
            pendingClaim.setStatus(Claim.ClaimStatus.PENDING);
            pendingClaim.setDemo(true);
            claimRepository.save(pendingClaim);
        }

        Notification n1 = new Notification();
        n1.setTargetUserId(maya.getId());
        n1.setTitle("Possible Match Found: Samsung Galaxy A54 Mobile Phone");
        n1.setMessage("A found black Samsung phone at the Student Union canteen matches your lost report.");
        n1.setCategory("MATCH_FOUND");
        n1.setRelatedReportId(lostPhone.getId());
        n1.setDemo(true);
        notificationRepository.save(n1);

        Notification n2 = new Notification();
        n2.setTargetUserId(maya.getId());
        n2.setTitle("Match Confirmed: Dell Inspiron 14 Silver Laptop");
        n2.setMessage("Elena Vance confirmed your laptop match. You can collect it from the Central Library desk.");
        n2.setCategory("STATUS_UPDATE");
        n2.setRelatedReportId(lostLaptop.getId());
        n2.setDemo(true);
        notificationRepository.save(n2);

        logActivity("Maya Lin", "user", "Submitted lost item", lostId.getTitle(), "lost");
        logActivity("Elena Vance", "admin", "Added found item", foundBook.getTitle(), "found");
        logActivity("Elena Vance", "admin", "Confirmed match", lostLaptop.getTitle(), "match");
    }

    private void seedDefaultCategories() {
        String[][] defaults = {
            {"Electronics", "Laptops, smartphones, headphones, chargers, and USB drives"},
            {"Bags & Luggage", "Backpacks, laptop sleeves, tote bags, and travel pouches"},
            {"Keys & Wallets", "Wallets, cardholders, room keys, and keychains"},
            {"Documents & IDs", "College ID cards, library cards, lab passes, and certificates"},
            {"Wearables & Jewelry", "Smartwatches, spectacles, rings, and wristwatches"},
            {"Academic Gear", "Textbooks, lab coats, calculators, and project notebooks"},
            {"Other", "Water bottles, umbrellas, and general personal items"}
        };
        for (String[] entry : defaults) {
            if (categoryRepository.findByNameIgnoreCase(entry[0]).isEmpty()) {
                Category c = new Category();
                c.setName(entry[0]);
                c.setDescription(entry[1]);
                c.setActive(true);
                c.setDemo(true);
                categoryRepository.save(c);
            }
        }
    }

    private LostItem saveLost(
        String title, String desc, String cat, String loc, String bld,
        LocalDate date, String colorBrand, String marks, LostItem.Status status, User reporter
    ) {
        LostItem r = new LostItem();
        r.setTitle(title);
        r.setDescription(desc);
        r.setCategory(cat);
        r.setLocation(loc);
        r.setBuilding(bld);
        r.setDateLost(date);
        r.setColorBrand(colorBrand);
        r.setIdentifyingMarks(marks);
        r.setContactPreference(reporter.getEmail());
        r.setStatus(status);
        r.setVerificationStatus(LostItem.VerificationStatus.VERIFIED);
        r.setVerifiedBy("Elena Vance");
        r.setReporter(reporter);
        r.setDemo(true);
        return lostItemRepository.save(r);
    }

    private FoundItem saveFound(
        String title, String desc, String cat, String loc, String bld,
        LocalDate date, String colorBrand, String marks, FoundItem.Status status, User reporter
    ) {
        FoundItem r = new FoundItem();
        r.setTitle(title);
        r.setDescription(desc);
        r.setCategory(cat);
        r.setLocation(loc);
        r.setBuilding(bld);
        r.setDateFound(date);
        r.setColorBrand(colorBrand);
        r.setIdentifyingMarks(marks);
        r.setContactPreference(reporter.getEmail());
        r.setStatus(status);
        r.setVerificationStatus(FoundItem.VerificationStatus.VERIFIED);
        r.setVerifiedBy("Elena Vance");
        r.setReporter(reporter);
        r.setDemo(true);
        return foundItemRepository.save(r);
    }

    private SmartMatch createMatch(LostItem lost, FoundItem found, SmartMatch.MatchStatus status, String reviewedBy) {
        var eval = matchingService.evaluatePair(lost, found);
        SmartMatch m = new SmartMatch();
        m.setLostItem(lost);
        m.setFoundItem(found);
        m.setSimilarityScore(eval.similarityScore());
        m.setNameScore(eval.nameScore());
        m.setDescriptionScore(eval.descriptionScore());
        m.setCategoryScore(eval.categoryScore());
        m.setLocationScore(eval.locationScore());
        m.setDateScore(eval.dateScore());
        m.setReasonsText(String.join("||", eval.reasons()));
        m.setMatchSummary(eval.summary());
        m.setStatus(status);
        m.setEngineSource("JAVA_SIMILARITY_ENGINE");
        m.setReviewedBy(reviewedBy);
        m.setDemo(true);
        return matchRepository.save(m);
    }

    private void logActivity(String actor, String role, String action, String target, String type) {
        ActivityLog a = new ActivityLog();
        a.setActorName(actor);
        a.setActorRole(role);
        a.setAction(action);
        a.setTargetTitle(target);
        a.setTargetType(type);
        a.setDemo(true);
        activityRepository.save(a);
    }
}
