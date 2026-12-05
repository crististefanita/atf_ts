package com.atf.governance.bridge;

import atf.governance.changes.TestChangeCli;
import com.fasterxml.jackson.databind.ObjectMapper;

/** Use the original test-change CLI after verifying the loaded publication. */
public final class TestChangeAudit {
    private TestChangeAudit() { }

    public static void main(String[] args) throws Exception {
        GovernancePublication.verify(TestChangeCli.class, new ObjectMapper());
        TestChangeCli.main(args);
    }
}
