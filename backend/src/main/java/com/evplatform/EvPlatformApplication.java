package com.evplatform;

import java.util.Locale;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableAsync
public class EvPlatformApplication {

    public static void main(String[] args) {
        useWindowsCertificateStore();
        SpringApplication.run(EvPlatformApplication.class, args);
    }

    /**
     * On Windows, trust the certificates Windows trusts (the same store Chrome uses) instead of only
     * Java's bundled list. Antivirus "mail/HTTPS scanning" re-signs Gmail's TLS certificate with its own
     * root, which Windows knows but Java does not — sending email then fails with "PKIX path building
     * failed". Certificates are still verified. Skipped if a trust store was configured explicitly.
     */
    static void useWindowsCertificateStore() {
        boolean windows = System.getProperty("os.name", "").toLowerCase(Locale.ROOT).startsWith("windows");
        if (windows && System.getProperty("javax.net.ssl.trustStoreType") == null
                && System.getProperty("javax.net.ssl.trustStore") == null) {
            System.setProperty("javax.net.ssl.trustStoreType", "Windows-ROOT");
            System.setProperty("javax.net.ssl.trustStore", "NONE");
        }
    }
}
