package com.durwankur.trainingcenter.config;

import com.durwankur.trainingcenter.catalog.Category;
import com.durwankur.trainingcenter.catalog.CategoryRepository;
import com.durwankur.trainingcenter.common.enums.CourseStatus;
import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import com.durwankur.trainingcenter.settings.FeatureToggle;
import com.durwankur.trainingcenter.settings.FeatureToggleRepository;
import com.durwankur.trainingcenter.settings.SystemSetting;
import com.durwankur.trainingcenter.settings.SystemSettingRepository;
import com.durwankur.trainingcenter.training.Course;
import com.durwankur.trainingcenter.training.CourseRepository;
import com.durwankur.trainingcenter.training.JsonLists;
import com.durwankur.trainingcenter.training.TrainingDtos;
import com.durwankur.trainingcenter.user.AppUser;
import com.durwankur.trainingcenter.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
@org.springframework.context.annotation.Profile("!prod")
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    // NOTE: Only runs in non-prod profiles (local/dev/test)
    // In production, run DB migrations manually and seed admin via env var.
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final CourseRepository courseRepository;
    private final FeatureToggleRepository featureToggleRepository;
    private final SystemSettingRepository systemSettingRepository;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.countByRole(Role.ADMIN) == 0) {
            userRepository.save(AppUser.builder()
                    .fullName("Durwankur Admin")
                    .email("admin@durwankurtraining.local")
                    .passwordHash(passwordEncoder.encode("Admin@12345"))
                    .role(Role.ADMIN)
                    .status(UserStatus.ACTIVE)
                    .build());
        }

        if (categoryRepository.count() == 0) {
            categoryRepository.save(Category.builder().name("Screens").slug("screens").description("Mobile display replacements").active(true).build());
            categoryRepository.save(Category.builder().name("Batteries").slug("batteries").description("Original and compatible batteries").active(true).build());
            categoryRepository.save(Category.builder().name("Accessories").slug("accessories").description("Tools, cases, chargers, and accessories").active(true).build());
        }

        seedDurwankurCourses();
        seedPublicSettings();

        if (featureToggleRepository.count() == 0) {
            featureToggleRepository.save(FeatureToggle.builder().moduleKey(com.durwankur.trainingcenter.common.enums.ModuleKey.ECOMMERCE).enabled(true).build());
            featureToggleRepository.save(FeatureToggle.builder().moduleKey(com.durwankur.trainingcenter.common.enums.ModuleKey.TRAINING).enabled(true).build());
            featureToggleRepository.save(FeatureToggle.builder().moduleKey(com.durwankur.trainingcenter.common.enums.ModuleKey.REPAIR).enabled(true).build());
            featureToggleRepository.save(FeatureToggle.builder().moduleKey(com.durwankur.trainingcenter.common.enums.ModuleKey.CONTACT).enabled(true).build());
        }
    }

    private void seedDurwankurCourses() {
        upsertCourse(
                "android-basic-to-advance",
                "Android Basic to Advance",
                "Hands-on Android hardware, software, IC-level diagnosis, micro soldering, schematic reading, live repair practice, and shop setup training.",
                new BigDecimal("20000.00"),
                new BigDecimal("2000.00"),
                "20 Days",
                List.of(
                        module("Module 1: Mobile Hardware Basics", "Android smartphone parts", "Motherboard components", "Block diagrams", "Board types", "ESD safety", "Repair tools and machines"),
                        module("Module 2: Tools & Equipment Training", "Multimeter", "DC power supply", "Hot air gun", "Soldering iron", "Microscope", "Ultrasonic cleaner", "CPU remover", "Reballing machine", "Flux and solder paste"),
                        module("Module 3: Power & Charging Section", "Battery line and BSI line", "Charging port repair", "Charging IC replacement", "No power diagnosis", "Dead phone repair", "Heating diagnosis"),
                        module("Module 4: Display & Touch Section", "LCD, AMOLED and OLED displays", "Display connector lines", "Backlight circuit", "Touch IC and touch lines", "Ghost touch repair"),
                        module("Module 5: Audio & Camera Section", "Speaker circuit", "Microphone circuit", "Ringer problem", "Earphone jack repair", "Front and back camera faults", "Flashlight circuit"),
                        module("Module 6: Keys & Sensors", "Power key repair", "Volume key repair", "Sensor line diagnosis"),
                        module("Module 7: Fault Finding & Measurement", "Short circuit finding", "Voltage testing", "Continuity testing", "Line tracing", "Board view software"),
                        module("Module 8: Network & RF Section", "SIM not detected", "No service", "IMEI null legal method", "Antenna line repair", "Network IC", "RF components", "Call drop problems"),
                        module("Module 9: IC Level Repair", "PMIC replacement", "Charging IC replacement", "Display IC replacement", "Audio IC replacement", "Network IC replacement", "CPU basics", "Underfill removal"),
                        module("Module 10: Micro Soldering & Micro Jumper", "Micro jumper", "Track repair", "Pad recovery", "Dot repair", "Broken line repair", "BGA soldering", "Reballing practice"),
                        module("Module 11: Water Damage & Dead Phone Repair", "Water damage treatment", "Corrosion cleaning", "Dead motherboard repair", "Rust removal", "Connector cleaning"),
                        module("Module 12: Advanced Faults", "No display but phone ON", "No charging but battery OK", "Motherboard heating", "Restarting problem", "Camera not working", "Touch not working"),
                        module("Module 13: Practical Training", "Live customer phone repair", "Board practice", "Fault diagnosis", "Hands-on IC replacement", "Jumper practice", "Micro work practice"),
                        module("Module 14: Business & Shop Setup", "Shop setup", "Tool list and cost", "Spare parts buying", "Customer handling", "Job card system", "Pricing and profit calculation", "Warranty rules", "Online promotion"),
                        module("Module 15: Latest Technology", "5G phone basics", "Latest Android model repair", "Foldable phone basics", "Type-C charging", "Fast charging", "Battery management system", "Face ID and fingerprint technology"),
                        module("Module 16: Schematic & Block Diagram", "Schematic introduction", "Android block diagrams", "Circuit diagram reading", "Section identification", "Signal flow", "Component symbols", "Practical diagnosis")
                ),
                List.of("Repair Android smartphones independently", "Do chip-level repairing", "Perform micro jumper and pad recovery", "Diagnose faults professionally", "Start a mobile repairing business")
        );

        upsertCourse(
                "iphone-basic-to-advance",
                "iPhone Basic to Advance",
                "Professional iPhone repair training covering electronics, iOS software, Face ID, boardview tools, schematic diagnosis, micro soldering, and advanced fault repair.",
                new BigDecimal("80000.00"),
                new BigDecimal("10000.00"),
                "20 Days",
                List.of(
                        module("Module 1: Electronic Components", "Resistor", "Capacitor", "Diode", "Transistor", "Coil and inductor", "Multimeter testing"),
                        module("Module 2: Tools & Equipment", "Multimeter", "DC power supply", "Hot air gun", "Microscope", "CPU removal", "CPU reballing", "Flux and jumper wire"),
                        module("Module 3: Power & Charging", "Battery data line", "Charging port repair", "Tristar and Hydra IC", "Charging IC", "No power diagnosis", "Heating analysis"),
                        module("Module 4: Display & Touch", "LCD and OLED displays", "Display connector lines", "Backlight circuit", "Touch IC", "Display IC", "Flickering and ghost touch"),
                        module("Module 5: Audio & Camera", "Speaker and microphone circuit", "Ringer problem", "Earphone circuit", "Camera faults", "Flashlight circuit"),
                        module("Module 6: Sensors & Peripherals", "Proximity sensor", "Touch ID", "Face ID", "Light sensor", "Gyroscope", "Power and volume keys", "Vibration motor"),
                        module("Module 7: Fault Finding", "Short circuit finding", "Voltage testing", "Continuity testing", "Line tracing", "Board-level troubleshooting"),
                        module("Module 8: iOS Software", "iOS restore", "iTunes flashing", "Dead software repair", "Backup and restore", "Boot loop repair", "Error code diagnosis"),
                        module("Module 9: Network & RF", "No service", "SIM not detected", "Baseband issue", "Antenna line repair", "Network IC", "Weak signal"),
                        module("Module 10: Chip-Level Repair", "Power IC", "Charging IC", "Audio IC", "Display IC", "Network IC", "CPU basics", "Underfill removal"),
                        module("Module 11: Micro Soldering", "Micro jumper", "Track repair", "Pad recovery", "Broken line repair", "CPU line jumper", "Reballing practice"),
                        module("Module 12: Water Damage", "Water damage treatment", "Corrosion cleaning", "Dead motherboard repair", "Connector cleaning", "Line short repair"),
                        module("Module 13: Advanced iPhone Faults", "No display but phone ON", "No charging but battery OK", "Heating problem", "Restart problem", "Touch not working", "Face ID not working", "Camera not working"),
                        module("Module 14: Practical Training", "Live customer phone repair", "Board practice", "IC replacement", "Micro jumper", "Fault diagnosis"),
                        module("Module 15: Schematic & Block Diagram", "iPhone schematics", "Motherboard block diagram", "Component symbol identification", "Power, charging and display sections", "Line tracing"),
                        module("Module 16: Boardview Software", "JCID Drawing", "ZXW Tools", "Phoneboard", "Component search", "Line tracing", "Test point identification", "Voltage and ground line finding"),
                        module("Module 17: Practical Diagnosis", "Dead phone diagnosis", "No power fault finding", "No charging fault analysis", "No display diagnosis", "Network diagnosis", "Short circuit detection"),
                        module("Module 18: Advanced Micro Level", "Schematic-based jumper", "CPU line tracing", "Pad recovery", "Face ID repair workflow", "Precision soldering practice")
                ),
                List.of("Repair iPhone hardware and software faults", "Use boardview and schematic tools", "Handle Face ID and battery data workflows", "Perform advanced micro soldering", "Specialize in premium iPhone repair")
        );
    }

    private void upsertCourse(String slug, String title, String summary, BigDecimal price, BigDecimal bookingAmount, String durationLabel, List<TrainingDtos.CourseModule> syllabus, List<String> outcomes) {
        Course course = courseRepository.findBySlug(slug).orElseGet(() -> Course.builder().slug(slug).seatsBooked(0).build());
        course.setTitle(title);
        course.setSummary(summary);
        course.setPrice(price);
        course.setBookingAmount(bookingAmount);
        course.setDurationLabel(durationLabel);
        course.setCertification("Course completion certificate");
        course.setSyllabusJson(JsonLists.stringify(syllabus));
        course.setOutcomesJson(JsonLists.stringify(outcomes));
        course.setSeatCapacity(course.getSeatCapacity() > 0 ? course.getSeatCapacity() : 30);
        course.setStartDate(course.getStartDate() == null ? LocalDate.now().plusWeeks(2) : course.getStartDate());
        course.setEndDate(course.getEndDate() == null ? LocalDate.now().plusWeeks(5) : course.getEndDate());
        course.setStatus(CourseStatus.PUBLISHED);
        courseRepository.save(course);
    }

    private TrainingDtos.CourseModule module(String name, String... topics) {
        return new TrainingDtos.CourseModule(name, List.of(topics));
    }

    private void seedPublicSettings() {
        setting("brand.name", "Durwankur Mobile Training Center", true);
        setting("brand.subtitle", "Mobile repairing training and service center in Pune", true);
        setting("contact.address", "Shop No. 25, 41 City Hub, Gadital, Pune 411028", true);
        setting("contact.phone.primary", "90287 70001", true);
        setting("contact.phone.secondary", "98232 77619", true);
        setting("social.instagram", "https://www.instagram.com/durwankur_mobile_training?igsh=MWs4cWUzenE3d2lrdQ%3D%3D&utm_source=qr", true);
        setting("social.youtube", "https://www.youtube.com/@durwankurmobilerepairingce3274", true);
        setting("social.whatsapp.primary", "https://wa.me/919028770001", true);
        setting("social.whatsapp.secondary", "https://wa.me/919823277619", true);
        setting("announce.text", "New mobile repairing batches and repair offers are updated every week.", true);
        setting("hero.media.1.url", "assets/durwankur-logo.jpg", true);
        setting("hero.media.1.type", "image", true);
        setting("hero.media.1.caption", "Durwankur Mobile Training Center", true);
        setting("hero.media.2.url", "", true);
        setting("hero.media.2.type", "image", true);
        setting("hero.media.2.caption", "Latest repair offers", true);
        setting("hero.media.3.url", "", true);
        setting("hero.media.3.type", "video", true);
        setting("hero.media.3.caption", "Workshop videos", true);
    }

    private void setting(String key, String value, boolean publicSetting) {
        SystemSetting setting = systemSettingRepository.findBySettingKey(key)
                .orElse(SystemSetting.builder().settingKey(key).build());
        setting.setSettingValue(value);
        setting.setPublicSetting(publicSetting);
        systemSettingRepository.save(setting);
    }
}
