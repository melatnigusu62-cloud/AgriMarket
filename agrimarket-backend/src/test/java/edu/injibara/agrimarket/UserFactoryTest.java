package edu.injibara.agrimarket;

import edu.injibara.agrimarket.factory.UserFactory;
import edu.injibara.agrimarket.model.User;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class UserFactoryTest {

    @Test
    void createsSellerWithNormalizedRoleAndEmail() {
        User u = UserFactory.createUser("Kebede", "KEBEDE@AgriMarket.edu.et", "pass123", "+251911223344", "seller", "");
        assertEquals("SELLER", u.getRole());
        assertEquals("kebede@agrimarket.edu.et", u.getEmail());
        assertEquals("Injibara", u.getLocation());
    }

    @Test
    void defaultsBlankRoleToBuyer() {
        User u = UserFactory.createUser("Hana", "hana@edu.et", "pass123", "+251900112233", " ", "Injibara");
        assertEquals("BUYER", u.getRole());
    }

    @Test
    void rejectsUnsupportedRole() {
        assertThrows(IllegalArgumentException.class, () ->
                UserFactory.createUser("Test", "t@edu.et", "123", "0911", "SUPERUSER", "Injibara"));
    }
}