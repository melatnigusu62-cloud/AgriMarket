package edu.injibara.agrimarket.factory;

import edu.injibara.agrimarket.model.User;
import java.util.Set;

public final class UserFactory {
    private static final Set<String> ROLES = Set.of("ADMIN", "SELLER", "BUYER");

    private UserFactory() {}

    public static User createUser(String name, String email, String password, String phone, String role, String location) {
        String normalizedRole = (role == null || role.isBlank()) ? "BUYER" : role.trim().toUpperCase();
        if (!ROLES.contains(normalizedRole)) {
            throw new IllegalArgumentException("Unsupported role: " + role);
        }
        User u = new User();
        u.setName(name.trim());
        u.setEmail(email.trim().toLowerCase());
        u.setPasswordHash(password);
        u.setPhone(phone.trim());
        u.setRole(normalizedRole);
        u.setLocation((location == null || location.isBlank()) ? "Injibara" : location.trim());
        return u;
    }
}