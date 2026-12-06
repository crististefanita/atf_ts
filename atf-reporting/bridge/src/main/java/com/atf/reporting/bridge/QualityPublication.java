package com.atf.reporting.bridge;

import atf.reporting.artifact.ReportArtifactInspector;
import atf.reporting.configuration.ReportingSettings;
import atf.reporting.console.AtfConsoleSink;
import atf.reporting.contract.AtfAssertion;
import atf.reporting.contract.AtfReportStatus;
import atf.reporting.extent.session.ExtentReportSession;
import atf.reporting.model.ReportField;
import atf.reporting.model.ReportObservation;
import atf.reporting.security.SensitiveDataRedactor;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.StreamSupport;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Element;

/** Publishes local analyzer evidence through the same pinned Extent renderer as the framework. */
public final class QualityPublication {
    private QualityPublication() { }

    public static void main(String[] args) throws Exception {
        if (args.length != 2 || !List.of("render", "inspect").contains(args[0]))
            throw new IllegalArgumentException("Expected render or inspect and an owned evidence directory.");
        var directory = Path.of(args[1]).toRealPath();
        var nativeReceipt = directory.resolve("quality-receipt.json");
        var html = directory.resolve("extent-report.html");
        var json = new ObjectMapper();
        var receipt = json.readTree(nativeReceipt.toFile());
        var checks = receipt.path("checks");
        if (receipt.path("schemaVersion").asInt() != 1 || !checks.isArray())
            throw new IllegalArgumentException("Restore the original analyzer receipt.");
        var analyzers = new ArrayList<String>();
        for (var check : checks) {
            validate(check);
            analyzers.add(check.path("id").asText());
        }
        if (!List.of(List.of("typescript", "eslint"), List.of("typescript", "eslint", "knip"), List.of("knip"),
                List.of("extent-cleanup")).contains(analyzers))
            throw new IllegalArgumentException("Restore the original analyzer inventory and order.");
        if (args[0].equals("render")) render(html, receipt);
        var violations = ReportArtifactInspector.inspect(html).violations().stream()
                .filter(issue -> !issue.equals("request response evidence split")).toList();
        if (!violations.isEmpty()) throw new IllegalStateException("Quality Extent contract failed: " + violations);
        var document = Jsoup.parse(Files.readString(html));
        var cases = document.select("#test-view .test-item > .test-contents > .mt-4 > .accordion > .card");
        if (cases.size() != checks.size()) throw new IllegalStateException("Restore the recorded analyzer cases.");
        var outcomes = new ArrayList<String>();
        int comparisons = 0;
        for (int i = 0; i < checks.size(); i++) {
            var check = checks.get(i);
            var owner = cases.get(i);
            var title = owner.selectFirst("> .card-header .card-title > a.node > span");
            var verdict = owner.selectFirst("> .card-header .node-info .badge.log");
            if (title == null || !title.text().equals(check.path("title").asText())
                    || verdict == null || !verdict.text().equalsIgnoreCase(status(check).name()))
                throw new IllegalStateException("Restore the original analyzer case title and native verdict.");
            outcomes.add(status(check).name());
            var rows = owner.select("table.helm-validation-table tbody tr").stream()
                    .map(row -> row.select("td").stream().map(Element::text).toList()).toList();
            var expected = assertions(check).stream().map(assertion -> List.of(display(assertion.name()),
                    display(assertion.expected()), display(assertion.actual()), assertion.passed() ? "✅" : "❌")).toList();
            if (!rows.equals(expected))
                throw new IllegalStateException("Restore the reviewed comparison rows for " + title.text() + ".");
            comparisons += rows.size();
        }
        if (comparisons != document.select("#test-view table.helm-validation-table tbody tr").size())
            throw new IllegalStateException("Unexpected comparison rows in the published Extent.");
        json.writeValue(System.out, Map.of("schemaVersion", 1, "nativeSha256", sha256(nativeReceipt),
                "htmlSha256", sha256(html), "rendererSha256", sha256(Path.of(ExtentReportSession.class
                        .getProtectionDomain().getCodeSource().getLocation().toURI())),
                "renderedComparisons", comparisons, "outcomes", outcomes));
    }

    private static void validate(JsonNode check) {
        if (!check.path("exitCode").isInt() || !check.path("findings").isArray()
                || check.path("version").asText().isBlank() || check.path("title").asText().isBlank()
                || !check.path("durationMs").isIntegralNumber() || check.path("durationMs").asLong() < 0)
            throw new IllegalArgumentException("Restore the native outcome, version and duration for each analyzer.");
    }

    private static String display(String value) {
        return value.replaceAll("\\s+", " ").strip();
    }

    private static void render(Path html, JsonNode receipt) {
        if (Files.exists(html)) throw new IllegalArgumentException("Choose a fresh output directory for each report.");
        var environment = Map.of("Suite", "TypeScript code quality", "Environment", "Local static analysis");
        try (var session = new ExtentReportSession(html, ReportingSettings.defaults(), new SensitiveDataRedactor(),
                AtfConsoleSink.noOp(), environment)) {
            for (var check : receipt.path("checks")) {
                var status = status(check);
                try (var scenario = session.startScenario("Code quality", check.path("title").asText(), List.of("Static analysis"));
                     var phase = scenario.startPhase("Verification")) {
                    phase.observation(new ReportObservation("Native result", List.of(
                            new ReportField("Tool version", check.path("version").asText()),
                            new ReportField("Duration (ms)", check.path("durationMs").asText()),
                            new ReportField("Source revision", receipt.path("sourceHead").asText()),
                            new ReportField("Source inputs SHA-256", receipt.path("inputsSha256").asText()),
                            new ReportField("Full evidence", "quality-receipt.json")
                    ), List.of(), List.of()));
                    try (var step = phase.startAssertionStep("Analyzer contract")) {
                        step.assertions(assertions(check));
                        step.complete(status);
                    }
                    phase.complete(status);
                    scenario.complete(status);
                }
            }
        }
    }

    private static AtfReportStatus status(JsonNode check) {
        return check.path("exitCode").asInt() == 0 && check.path("findings").isEmpty()
                ? AtfReportStatus.PASS : AtfReportStatus.FAIL;
    }

    private static List<AtfAssertion> assertions(JsonNode check) {
        int findings = check.path("findings").size();
        int exitCode = check.path("exitCode").asInt();
        var rows = new ArrayList<>(List.of(
                new AtfAssertion("Native exit code", "0", Integer.toString(exitCode), exitCode == 0),
                new AtfAssertion("Diagnostics", "0", Integer.toString(findings), findings == 0)));
        if (check.path("id").asText().equals("knip")) {
            rows.add(category(check, "Unused files", Set.of("files")));
            rows.add(category(check, "Unused exports and types", Set.of("exports", "types", "nsExports", "nsTypes",
                    "enumMembers", "namespaceMembers")));
            rows.add(category(check, "Unused dependencies", Set.of("dependencies", "devDependencies", "optionalPeerDependencies")));
        }
        if (check.path("id").asText().equals("extent-cleanup")) {
            for (var trial : check.path("trials")) {
                for (var test : trial.path("cases")) {
                    var outcome = test.path("outcome").asText();
                    rows.add(new AtfAssertion("Trial " + trial.path("iteration").asInt() + " · " + test.path("name").asText(),
                            "PASS", outcome, outcome.equals("PASS")));
                }
            }
        }
        for (int i = 0; i < Math.min(findings, 12); i++) {
            var finding = check.path("findings").get(i);
            rows.add(new AtfAssertion(finding.path("location").asText() + " · " + finding.path("rule").asText(),
                    "No diagnostic", finding.path("message").asText(), false));
        }
        return rows;
    }

    private static AtfAssertion category(JsonNode check, String name, Set<String> rules) {
        var count = StreamSupport.stream(check.path("findings").spliterator(), false)
                .filter(finding -> rules.contains(finding.path("rule").asText())).count();
        return new AtfAssertion(name, "0", Long.toString(count), count == 0);
    }

    private static String sha256(Path path) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(path)));
    }
}
