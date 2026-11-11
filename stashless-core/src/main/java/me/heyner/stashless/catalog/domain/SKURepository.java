package me.heyner.stashless.catalog.domain;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.ListCrudRepository;

public interface SKURepository extends ListCrudRepository<SKU, UUID> {
  @Query("SELECT s FROM SKU s WHERE s.product.id = :productId")
  List<SKU> findByProductId(UUID productId);
}
