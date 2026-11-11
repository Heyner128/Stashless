package me.heyner.stashless.shared.domain;

public class ExistingEntityException extends RuntimeException {
  public ExistingEntityException(String name) {
    super("The entity " + name + " already exists");
  }
}
